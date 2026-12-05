import json
import re
import time
from typing import Any, Optional

import httpx

from app.core.errors import (
    NonRetryableProviderError,
    ProviderAuthError,
    ProviderTimeoutError,
    QuotaExhaustedError,
    RateLimitError,
    RetryableProviderError,
)
from app.providers.base import LanguageModelProvider, LlmResult, ModelInfo
from app.schemas.contracts import UsageRecord


def extract_json_payload(raw_text: str) -> Optional[dict[str, Any]]:
    """Parse JSON safely, handling optional markdown code fences."""
    cleaned = raw_text.strip()
    fence_match = re.search(r"```(?:json)?\s*(\{.*\})\s*```", cleaned, flags=re.DOTALL)
    if fence_match:
        cleaned = fence_match.group(1).strip()
    try:
        parsed = json.loads(cleaned)
        return parsed if isinstance(parsed, dict) else None
    except json.JSONDecodeError:
        start = cleaned.find("{")
        end = cleaned.rfind("}")
        if start != -1 and end > start:
            try:
                parsed = json.loads(cleaned[start : end + 1])
                return parsed if isinstance(parsed, dict) else None
            except json.JSONDecodeError:
                return None
        return None


class GeminiLlmProvider(LanguageModelProvider):
    """Google Gemini API REST adapter (free-tier eligible models via Google AI Studio)."""

    API_ROOT = "https://generativelanguage.googleapis.com/v1beta/models"

    def __init__(self, api_key: str, model: str = "gemini-3.8-flash", timeout_seconds: float = 60.0):
        self.api_key = api_key
        self.model = model
        self.timeout_seconds = timeout_seconds

    def get_model_information(self) -> ModelInfo:
        return ModelInfo(
            provider="gemini",
            model=self.model,
            version=None,
            access_type="free_hosted_api",
        )

    async def generate(
        self,
        system_prompt: str,
        user_prompt: str,
        *,
        operation_type: str = "llm.generate",
        temperature: float = 0.2,
    ) -> LlmResult:
        return await self._call(
            system_prompt=system_prompt,
            user_prompt=user_prompt,
            operation_type=operation_type,
            temperature=temperature,
            json_mode=False,
        )

    async def generate_structured(
        self,
        system_prompt: str,
        user_prompt: str,
        *,
        operation_type: str = "llm.generate_structured",
        temperature: float = 0.1,
        schema_hint: Optional[dict[str, Any]] = None,
    ) -> LlmResult:
        return await self._call(
            system_prompt=system_prompt,
            user_prompt=user_prompt,
            operation_type=operation_type,
            temperature=temperature,
            json_mode=True,
        )

    async def _call(
        self,
        *,
        system_prompt: str,
        user_prompt: str,
        operation_type: str,
        temperature: float,
        json_mode: bool,
    ) -> LlmResult:
        if not self.api_key:
            raise ProviderAuthError("GEMINI_API_KEY is not configured.", "gemini", self.model)

        url = f"{self.API_ROOT}/{self.model}:generateContent"
        generation_config: dict[str, Any] = {"temperature": temperature}
        if json_mode:
            generation_config["responseMimeType"] = "application/json"

        payload = {
            "systemInstruction": {"parts": [{"text": system_prompt}]},
            "contents": [{"role": "user", "parts": [{"text": user_prompt}]}],
            "generationConfig": generation_config,
        }

        started = time.perf_counter()
        try:
            async with httpx.AsyncClient(timeout=self.timeout_seconds) as client:
                response = await client.post(
                    url,
                    params={"key": self.api_key},
                    json=payload,
                )
        except httpx.TimeoutException as exc:
            raise ProviderTimeoutError(
                f"Gemini request timed out after {self.timeout_seconds}s.",
                "gemini",
                self.model,
            ) from exc
        except httpx.HTTPError as exc:
            raise RetryableProviderError(f"Gemini network error: {exc}", "gemini", self.model) from exc

        elapsed_ms = int((time.perf_counter() - started) * 1000)
        self._raise_for_status(response)

        data = response.json()
        candidates = data.get("candidates") or []
        if not candidates:
            raise RetryableProviderError("Gemini returned empty candidates list.", "gemini", self.model)

        parts = (candidates[0].get("content") or {}).get("parts") or []
        text = "".join(part.get("text", "") for part in parts).strip()

        usage_meta = data.get("usageMetadata") or {}
        input_tokens = usage_meta.get("promptTokenCount")
        output_tokens = usage_meta.get("candidatesTokenCount")
        model_version = data.get("modelVersion")

        usage = UsageRecord(
            provider="gemini",
            model=self.model,
            model_version=model_version,
            operation_type=operation_type,
            input_tokens=int(input_tokens) if isinstance(input_tokens, int) else None,
            output_tokens=int(output_tokens) if isinstance(output_tokens, int) else None,
            audio_duration_seconds=None,
            processing_duration_ms=elapsed_ms,
            status="SUCCESS",
            estimated_cost_usd=0.0,
            was_fallback=False,
        )

        return LlmResult(
            text=text,
            parsed_json=extract_json_payload(text) if json_mode else None,
            provider="gemini",
            model=self.model,
            usage=usage,
        )

    def _raise_for_status(self, response: httpx.Response) -> None:
        if response.status_code < 400:
            return
        body = response.text[:500]
        lower = body.lower()
        if response.status_code in (401, 403):
            raise ProviderAuthError(f"Gemini auth error ({response.status_code}): {body}", "gemini", self.model)
        if response.status_code == 429:
            if "quota" in lower or "daily" in lower or "resource_exhausted" in lower:
                raise QuotaExhaustedError(f"Gemini quota exhausted: {body}", "gemini", self.model)
            raise RateLimitError(f"Gemini rate limited: {body}", "gemini", self.model)
        if response.status_code >= 500:
            raise RetryableProviderError(f"Gemini server error ({response.status_code}): {body}", "gemini", self.model)
        raise NonRetryableProviderError(
            f"Gemini rejected request ({response.status_code}): {body}",
            "gemini",
            self.model,
            status_code=response.status_code,
        )
