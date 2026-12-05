import time

import httpx

from app.core.errors import (
    NonRetryableProviderError,
    ProviderAuthError,
    ProviderTimeoutError,
    QuotaExhaustedError,
    RateLimitError,
    RetryableProviderError,
)
from app.providers.base import EmbeddingProvider, EmbeddingResult, ModelInfo
from app.schemas.contracts import UsageRecord


class GeminiEmbeddingProvider(EmbeddingProvider):
    """Google Gemini Embeddings adapter supporting Matryoshka outputDimensionality."""

    API_ROOT = "https://generativelanguage.googleapis.com/v1beta/models"

    def __init__(
        self,
        api_key: str,
        model: str = "gemini-embedding-001",
        dimensions: int = 768,
        timeout_seconds: float = 60.0,
    ):
        self.api_key = api_key
        self.model = model
        self.dimensions = dimensions
        self.timeout_seconds = timeout_seconds

    def get_model_information(self) -> ModelInfo:
        return ModelInfo(
            provider="gemini",
            model=self.model,
            version=None,
            access_type="free_hosted_api",
            dimensions=self.dimensions,
        )

    async def generate_embeddings(
        self,
        texts: list[str],
        *,
        operation_type: str = "embedding.generate",
    ) -> EmbeddingResult:
        if not self.api_key:
            raise ProviderAuthError("GEMINI_API_KEY is not configured.", "gemini", self.model)

        url = f"{self.API_ROOT}/{self.model}:batchEmbedContents"
        requests_payload = [
            {
                "model": f"models/{self.model}",
                "content": {"parts": [{"text": text}]},
                "outputDimensionality": self.dimensions,
            }
            for text in texts
        ]

        started = time.perf_counter()
        try:
            async with httpx.AsyncClient(timeout=self.timeout_seconds) as client:
                response = await client.post(
                    url,
                    params={"key": self.api_key},
                    json={"requests": requests_payload},
                )
        except httpx.TimeoutException as exc:
            raise ProviderTimeoutError(
                f"Gemini embeddings timed out after {self.timeout_seconds}s.",
                "gemini",
                self.model,
            ) from exc
        except httpx.HTTPError as exc:
            raise RetryableProviderError(
                f"Gemini embeddings network error: {exc}",
                "gemini",
                self.model,
            ) from exc

        elapsed_ms = int((time.perf_counter() - started) * 1000)
        self._raise_for_status(response)

        data = response.json()
        raw_embeddings = data.get("embeddings") or []
        vectors = [item.get("values", []) for item in raw_embeddings]
        if len(vectors) != len(texts):
            raise RetryableProviderError(
                f"Expected {len(texts)} embeddings, received {len(vectors)}.",
                "gemini",
                self.model,
            )

        for vec in vectors:
            if len(vec) != self.dimensions:
                raise NonRetryableProviderError(
                    f"Embedding dimension mismatch: expected {self.dimensions}, got {len(vec)}.",
                    "gemini",
                    self.model,
                )

        usage = UsageRecord(
            provider="gemini",
            model=self.model,
            model_version=None,
            operation_type=operation_type,
            input_tokens=None,
            output_tokens=None,
            audio_duration_seconds=None,
            processing_duration_ms=elapsed_ms,
            status="SUCCESS",
            estimated_cost_usd=0.0,
            was_fallback=False,
        )
        return EmbeddingResult(
            vectors=vectors,
            dimensions=self.dimensions,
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
            raise ProviderAuthError(f"Gemini embedding auth error: {body}", "gemini", self.model)
        if response.status_code == 429:
            if "quota" in lower or "daily" in lower:
                raise QuotaExhaustedError(f"Gemini embedding quota exhausted: {body}", "gemini", self.model)
            raise RateLimitError(f"Gemini embedding rate limited: {body}", "gemini", self.model)
        if response.status_code >= 500:
            raise RetryableProviderError(f"Gemini embedding server error: {body}", "gemini", self.model)
        raise NonRetryableProviderError(
            f"Gemini embedding request error: {body}",
            "gemini",
            self.model,
            status_code=response.status_code,
        )
