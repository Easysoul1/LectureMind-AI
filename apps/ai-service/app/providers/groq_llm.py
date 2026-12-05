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
from app.providers.gemini_llm import extract_json_payload
from app.schemas.contracts import UsageRecord


class GroqLlmProvider(LanguageModelProvider):
    """Groq OpenAI-compatible LLM adapter (e.g., openai/gpt-oss-120b, qwen/qwen3.8-27b)."""

    BASE_URL = "https://api.groq.com/openai/v1/chat/completions"

    def __init__(self, api_key: str, model: str = "openai/gpt-oss-120b", timeout_seconds: float = 60.0):
        self.api_key = api_key
        self.model = model
        self.timeout_seconds = timeout_seconds

    def get_model_information(self) -> ModelInfo:
        return ModelInfo(
            provider="groq",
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
            raise ProviderAuthError("GROQ_API_KEY is not configured.", "groq", self.model)

        payload: dict[str, Any] = {
            "model": self.model,
            "temperature": temperature,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
        }
        if json_mode:
            payload["response_format"] = {"type": "json_object"}

        started = time.perf_counter()
        try:
            async with httpx.AsyncClient(timeout=self.timeout_seconds) as client:
                response = await client.post(
                    self.BASE_URL,
                    headers={"Authorization": f"Bearer {self.api_key}"},
                    json=payload,
                )
        except httpx.TimeoutException as exc:
            raise ProviderTimeoutError(
                f"Groq LLM request timed out after {self.timeout_seconds}s.",
                "groq",
                self.model,
            ) from exc
        except httpx.HTTPError as exc:
            raise RetryableProviderError(f"Groq LLM network error: {exc}", "groq", self.model) from exc

        elapsed_ms = int((time.perf_counter() - started) * 1000)
        self._raise_for_status(response)

        data = response.json()
        choices = data.get("choices") or []
        if not choices:
            raise RetryableProviderError("Groq LLM returned empty choices.", "groq", self.model)

        text = ((choices[0].get("message") or {}).get("content") or "").strip()
        usage_meta = data.get("usage") or {}
        input_tokens = usage_meta.get("prompt_tokens")
        output_tokens = usage_meta.get("completion_tokens")

        usage = UsageRecord(
            provider="groq",
            model=self.model,
            model_version=None,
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
            provider="groq",
            model=self.model,
            usage=usage,
        )

    def _raise_for_status(self, response: httpx.Response) -> None:
        if response.status_code < 400:
            return
        body = response.text[:500]
        lower = body.lower()
        if response.status_code in (401, 403):
            raise ProviderAuthError(f"Groq auth error ({response.status_code}): {body}", "groq", self.model)
        if response.status_code in (413, 429):
            if "daily" in lower or "tpd" in lower or "quota" in lower:
                raise QuotaExhaustedError(f"Groq LLM quota exhausted: {body}", "groq", self.model)
            retry_after = response.headers.get("retry-after")
            retry_sec = float(retry_after) if retry_after and retry_after.replace(".", "", 1).isdigit() else None
            raise RateLimitError(
                f"Groq LLM rate/TPM limit hit: {body}",
                "groq",
                self.model,
                retry_after_seconds=retry_sec,
            )
        if response.status_code >= 500:
            raise RetryableProviderError(f"Groq LLM server error ({response.status_code}): {body}", "groq", self.model)
        raise NonRetryableProviderError(
            f"Groq LLM rejected request ({response.status_code}): {body}",
            "groq",
            self.model,
            status_code=response.status_code,
        )
