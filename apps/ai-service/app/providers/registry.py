import asyncio
import logging
from typing import Any, Callable, Optional, TypeVar

from app.core.config import Settings
from app.core.errors import ProviderError, QuotaExhaustedError, RateLimitError
from app.providers.base import (
    EmbeddingProvider,
    EmbeddingResult,
    LanguageModelProvider,
    LlmResult,
    SpeechRecognitionProvider,
    TranscriptionResult,
)
from app.providers.gemini_embedding import GeminiEmbeddingProvider
from app.providers.gemini_llm import GeminiLlmProvider
from app.providers.groq_asr import GroqWhisperProvider
from app.providers.groq_llm import GroqLlmProvider
from app.providers.mock_providers import MockAsrProvider, MockEmbeddingProvider, MockLlmProvider

logger = logging.getLogger(__name__)
T = TypeVar("T")


class ProviderRegistry:
    """
    Factory and resilience manager for ASR, LLM, and Embedding providers.
    Handles retryable errors with exponential backoff and configurable fallback
    without ever hiding which provider/model actually produced the output.
    """

    def __init__(
        self,
        settings: Settings,
        *,
        asr_provider: Optional[SpeechRecognitionProvider] = None,
        asr_fallback: Optional[SpeechRecognitionProvider] = None,
        llm_provider: Optional[LanguageModelProvider] = None,
        llm_fallback: Optional[LanguageModelProvider] = None,
        embedding_provider: Optional[EmbeddingProvider] = None,
    ):
        self.settings = settings
        self.asr_primary = asr_provider or self._build_asr(settings.asr_provider, settings.asr_model)
        self.asr_fallback = asr_fallback or (
            self._build_asr(settings.asr_fallback_provider, settings.asr_fallback_model)
            if settings.asr_fallback_provider and settings.asr_fallback_model
            else None
        )
        self.llm_primary = llm_provider or self._build_llm(settings.llm_provider, settings.llm_model)
        self.llm_fallback = llm_fallback or (
            self._build_llm(settings.llm_fallback_provider, settings.llm_fallback_model)
            if settings.llm_fallback_provider and settings.llm_fallback_model
            else None
        )
        self.embedding_primary = embedding_provider or self._build_embedding(
            settings.embedding_provider,
            settings.embedding_model,
            settings.embedding_dimensions,
        )

    def _build_asr(self, provider_name: str, model: str) -> SpeechRecognitionProvider:
        name = provider_name.strip().lower()
        if name == "groq":
            return GroqWhisperProvider(
                api_key=self.settings.groq_api_key,
                model=model,
                timeout_seconds=self.settings.provider_timeout_seconds,
            )
        if name == "mock":
            return MockAsrProvider(model=model or "mock-asr-v1")
        raise ValueError(f"Unsupported ASR_PROVIDER '{provider_name}'. Supported: groq, mock")

    def _build_llm(self, provider_name: str, model: str) -> LanguageModelProvider:
        name = provider_name.strip().lower()
        if name == "gemini":
            return GeminiLlmProvider(
                api_key=self.settings.gemini_api_key,
                model=model,
                timeout_seconds=self.settings.provider_timeout_seconds,
            )
        if name == "groq":
            return GroqLlmProvider(
                api_key=self.settings.groq_api_key,
                model=model,
                timeout_seconds=self.settings.provider_timeout_seconds,
            )
        if name == "mock":
            return MockLlmProvider(model=model or "mock-llm-v1")
        raise ValueError(f"Unsupported LLM_PROVIDER '{provider_name}'. Supported: gemini, groq, mock")

    def _build_embedding(self, provider_name: str, model: str, dimensions: int) -> EmbeddingProvider:
        name = provider_name.strip().lower()
        if name == "gemini":
            return GeminiEmbeddingProvider(
                api_key=self.settings.gemini_api_key,
                model=model,
                dimensions=dimensions,
                timeout_seconds=self.settings.provider_timeout_seconds,
            )
        if name == "mock":
            return MockEmbeddingProvider(dimensions=dimensions, model=model or "mock-embedding-v1")
        raise ValueError(f"Unsupported EMBEDDING_PROVIDER '{provider_name}'. Supported: gemini, mock")

    async def _execute_with_retry(self, fn: Callable[[], Any]) -> Any:
        attempts = max(1, self.settings.provider_max_retries)
        last_error: Optional[Exception] = None
        for attempt in range(1, attempts + 1):
            try:
                return await fn()
            except ProviderError as exc:
                last_error = exc
                if not exc.retryable or attempt >= attempts:
                    raise
                delay = exc.retry_after_seconds if exc.retry_after_seconds is not None else min(4.0, 0.25 * (2 ** (attempt - 1)))
                logger.warning(
                    "Retryable provider error (%s/%s) attempt %d/%d: %s; sleeping %.2fs",
                    exc.provider,
                    exc.model,
                    attempt,
                    attempts,
                    exc.message,
                    delay,
                )
                await asyncio.sleep(delay)
        assert last_error is not None
        raise last_error

    async def transcribe(
        self,
        audio_file_path: str,
        *,
        prompt: Optional[str] = None,
        language: Optional[str] = None,
        chunk_index: int = 0,
        chunk_duration_seconds: Optional[float] = None,
    ) -> TranscriptionResult:
        try:
            return await self._execute_with_retry(
                lambda: self.asr_primary.transcribe(
                    audio_file_path,
                    prompt=prompt,
                    language=language,
                    chunk_index=chunk_index,
                    chunk_duration_seconds=chunk_duration_seconds,
                )
            )
        except (QuotaExhaustedError, RateLimitError, ProviderError) as primary_err:
            if not self.asr_fallback:
                raise
            logger.warning(
                "Primary ASR (%s/%s) failed (%s). Falling back to %s/%s.",
                primary_err.provider,
                primary_err.model,
                primary_err.code,
                self.asr_fallback.get_model_information().provider,
                self.asr_fallback.get_model_information().model,
            )
            result: TranscriptionResult = await self._execute_with_retry(
                lambda: self.asr_fallback.transcribe(
                    audio_file_path,
                    prompt=prompt,
                    language=language,
                    chunk_index=chunk_index,
                    chunk_duration_seconds=chunk_duration_seconds,
                )
            )
            result.usage.was_fallback = True
            return result

    async def generate_structured(
        self,
        system_prompt: str,
        user_prompt: str,
        *,
        operation_type: str,
        temperature: float = 0.1,
    ) -> LlmResult:
        try:
            return await self._execute_with_retry(
                lambda: self.llm_primary.generate_structured(
                    system_prompt,
                    user_prompt,
                    operation_type=operation_type,
                    temperature=temperature,
                )
            )
        except (QuotaExhaustedError, RateLimitError, ProviderError) as primary_err:
            if not self.llm_fallback:
                raise
            logger.warning(
                "Primary LLM (%s/%s) failed (%s). Falling back to %s/%s.",
                primary_err.provider,
                primary_err.model,
                primary_err.code,
                self.llm_fallback.get_model_information().provider,
                self.llm_fallback.get_model_information().model,
            )
            result: LlmResult = await self._execute_with_retry(
                lambda: self.llm_fallback.generate_structured(
                    system_prompt,
                    user_prompt,
                    operation_type=operation_type,
                    temperature=temperature,
                )
            )
            if result.usage:
                result.usage.was_fallback = True
            return result

    async def generate_embeddings(
        self,
        texts: list[str],
        *,
        operation_type: str = "embedding.generate",
    ) -> EmbeddingResult:
        return await self._execute_with_retry(
            lambda: self.embedding_primary.generate_embeddings(texts, operation_type=operation_type)
        )
