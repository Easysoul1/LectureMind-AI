import math
import time
from pathlib import Path
from typing import Optional

import httpx

from app.core.errors import (
    NonRetryableProviderError,
    ProviderAuthError,
    ProviderTimeoutError,
    QuotaExhaustedError,
    RateLimitError,
    RetryableProviderError,
)
from app.providers.base import (
    ModelInfo,
    ProviderLimits,
    SpeechRecognitionProvider,
    TranscriptionResult,
)
from app.schemas.contracts import TranscriptSegmentSchema, UsageRecord


class GroqWhisperProvider(SpeechRecognitionProvider):
    """Groq OpenAI-compatible Whisper ASR adapter (whisper-large-v3 / whisper-large-v3-turbo)."""

    BASE_URL = "https://api.groq.com/openai/v1/audio/transcriptions"
    SUPPORTED_FORMATS = ["flac", "mp3", "m4a", "mpeg", "mpga", "ogg", "wav", "webm"]

    def __init__(self, api_key: str, model: str = "whisper-large-v3", timeout_seconds: float = 60.0):
        self.api_key = api_key
        self.model = model
        self.timeout_seconds = timeout_seconds

    def get_supported_formats(self) -> list[str]:
        return list(self.SUPPORTED_FORMATS)

    def get_model_information(self) -> ModelInfo:
        return ModelInfo(
            provider="groq",
            model=self.model,
            version=None,
            access_type="free_hosted_api",
        )

    def get_provider_limits(self) -> ProviderLimits:
        return ProviderLimits(
            max_file_size_bytes=25 * 1024 * 1024,
            requests_per_minute=20,
            requests_per_day=2000,
            audio_seconds_per_hour=7200,
        )

    async def transcribe(
        self,
        audio_file_path: str,
        *,
        prompt: Optional[str] = None,
        language: Optional[str] = None,
        chunk_index: int = 0,
        chunk_duration_seconds: Optional[float] = None,
    ) -> TranscriptionResult:
        if not self.api_key:
            raise ProviderAuthError(
                "GROQ_API_KEY is not configured.",
                provider="groq",
                model=self.model,
            )

        path = Path(audio_file_path)
        if not path.exists():
            raise NonRetryableProviderError(
                f"Audio chunk file does not exist: {audio_file_path}",
                provider="groq",
                model=self.model,
                status_code=400,
            )

        started = time.perf_counter()
        headers = {"Authorization": f"Bearer {self.api_key}"}
        data: dict[str, str] = {
            "model": self.model,
            "response_format": "verbose_json",
            "temperature": "0",
        }
        if prompt:
            data["prompt"] = prompt[:896]
        if language:
            data["language"] = language

        try:
            with path.open("rb") as audio_fp:
                files = {"file": (path.name, audio_fp, "audio/mpeg")}
                async with httpx.AsyncClient(timeout=self.timeout_seconds) as client:
                    response = await client.post(
                        self.BASE_URL,
                        headers=headers,
                        data=data,
                        files=files,
                    )
        except httpx.TimeoutException as exc:
            raise ProviderTimeoutError(
                f"Groq ASR request timed out after {self.timeout_seconds}s.",
                provider="groq",
                model=self.model,
            ) from exc
        except httpx.HTTPError as exc:
            raise RetryableProviderError(
                f"Groq ASR network error: {exc}",
                provider="groq",
                model=self.model,
            ) from exc

        elapsed_ms = int((time.perf_counter() - started) * 1000)
        self._raise_for_status(response)

        payload = response.json()
        full_text = (payload.get("text") or "").strip()
        raw_segments = payload.get("segments") or []
        reported_duration = payload.get("duration") or chunk_duration_seconds

        segments: list[TranscriptSegmentSchema] = []
        for idx, seg in enumerate(raw_segments):
            avg_logprob = seg.get("avg_logprob")
            no_speech_prob = seg.get("no_speech_prob")
            confidence: Optional[float] = None
            is_uncertain = False
            uncertainty_reason: Optional[str] = None

            if isinstance(avg_logprob, (int, float)):
                confidence = round(min(1.0, max(0.0, math.exp(avg_logprob))), 4)
                if confidence < 0.55:
                    is_uncertain = True
                    uncertainty_reason = f"Low ASR confidence ({confidence:.2f})"
            if isinstance(no_speech_prob, (int, float)) and no_speech_prob > 0.65:
                is_uncertain = True
                uncertainty_reason = (
                    f"{uncertainty_reason}; " if uncertainty_reason else ""
                ) + f"High no-speech probability ({no_speech_prob:.2f})"

            seg_text = (seg.get("text") or "").strip()
            if not seg_text:
                continue
            segments.append(
                TranscriptSegmentSchema(
                    segment_index=idx,
                    chunk_index=chunk_index,
                    start_seconds=round(float(seg.get("start", 0.0)), 3),
                    end_seconds=round(float(seg.get("end", 0.0)), 3),
                    text=seg_text,
                    speaker_label=None,
                    confidence=confidence,
                    is_uncertain=is_uncertain,
                    uncertainty_reason=uncertainty_reason,
                )
            )

        if not segments and full_text:
            segments.append(
                TranscriptSegmentSchema(
                    segment_index=0,
                    chunk_index=chunk_index,
                    start_seconds=0.0,
                    end_seconds=round(float(reported_duration or 0.0), 3),
                    text=full_text,
                )
            )

        usage = UsageRecord(
            provider="groq",
            model=self.model,
            model_version=None,
            operation_type="asr.transcribe",
            input_tokens=None,
            output_tokens=None,
            audio_duration_seconds=float(reported_duration) if reported_duration is not None else None,
            processing_duration_ms=elapsed_ms,
            status="SUCCESS",
            estimated_cost_usd=0.0,
            was_fallback=False,
        )
        return TranscriptionResult(
            text=full_text,
            segments=segments,
            provider="groq",
            model=self.model,
            usage=usage,
            language=payload.get("language"),
        )

    def _raise_for_status(self, response: httpx.Response) -> None:
        if response.status_code < 400:
            return
        body = response.text[:500]
        lower = body.lower()
        if response.status_code in (401, 403):
            raise ProviderAuthError(f"Groq auth failed ({response.status_code}): {body}", "groq", self.model)
        if response.status_code == 429:
            retry_after = response.headers.get("retry-after")
            retry_sec = float(retry_after) if retry_after and retry_after.replace(".", "", 1).isdigit() else None
            if "quota" in lower or "daily" in lower or "exceeded your current" in lower:
                raise QuotaExhaustedError(f"Groq ASR quota exhausted: {body}", "groq", self.model)
            raise RateLimitError(f"Groq ASR rate limited: {body}", "groq", self.model, retry_after_seconds=retry_sec)
        if response.status_code >= 500:
            raise RetryableProviderError(f"Groq ASR server error ({response.status_code}): {body}", "groq", self.model)
        raise NonRetryableProviderError(
            f"Groq ASR rejected request ({response.status_code}): {body}",
            "groq",
            self.model,
            status_code=response.status_code,
        )
