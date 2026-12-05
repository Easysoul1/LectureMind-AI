from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import Any, Optional

from app.schemas.contracts import TranscriptSegmentSchema, UsageRecord


@dataclass
class ModelInfo:
    provider: str
    model: str
    version: Optional[str] = None
    access_type: str = "free_hosted_api"
    context_window: Optional[int] = None
    dimensions: Optional[int] = None


@dataclass
class ProviderLimits:
    max_file_size_bytes: Optional[int] = None
    requests_per_minute: Optional[int] = None
    requests_per_day: Optional[int] = None
    tokens_per_minute: Optional[int] = None
    audio_seconds_per_hour: Optional[int] = None


@dataclass
class TranscriptionResult:
    text: str
    segments: list[TranscriptSegmentSchema]
    provider: str
    model: str
    usage: UsageRecord
    language: Optional[str] = None


@dataclass
class LlmResult:
    text: str
    parsed_json: Optional[dict[str, Any]] = None
    provider: str = ""
    model: str = ""
    usage: Optional[UsageRecord] = None


@dataclass
class EmbeddingResult:
    vectors: list[list[float]]
    dimensions: int
    provider: str
    model: str
    usage: UsageRecord


class SpeechRecognitionProvider(ABC):
    """Provider-independent speech-to-text interface."""

    @abstractmethod
    async def transcribe(
        self,
        audio_file_path: str,
        *,
        prompt: Optional[str] = None,
        language: Optional[str] = None,
        chunk_index: int = 0,
        chunk_duration_seconds: Optional[float] = None,
    ) -> TranscriptionResult:
        raise NotImplementedError

    @abstractmethod
    def get_supported_formats(self) -> list[str]:
        raise NotImplementedError

    @abstractmethod
    def get_model_information(self) -> ModelInfo:
        raise NotImplementedError

    @abstractmethod
    def get_provider_limits(self) -> ProviderLimits:
        raise NotImplementedError


class LanguageModelProvider(ABC):
    """Provider-independent large language model interface."""

    @abstractmethod
    async def generate(
        self,
        system_prompt: str,
        user_prompt: str,
        *,
        operation_type: str = "llm.generate",
        temperature: float = 0.2,
    ) -> LlmResult:
        raise NotImplementedError

    @abstractmethod
    async def generate_structured(
        self,
        system_prompt: str,
        user_prompt: str,
        *,
        operation_type: str = "llm.generate_structured",
        temperature: float = 0.1,
        schema_hint: Optional[dict[str, Any]] = None,
    ) -> LlmResult:
        raise NotImplementedError

    @abstractmethod
    def get_model_information(self) -> ModelInfo:
        raise NotImplementedError


class EmbeddingProvider(ABC):
    """Provider-independent embedding generation interface."""

    @abstractmethod
    async def generate_embeddings(
        self,
        texts: list[str],
        *,
        operation_type: str = "embedding.generate",
    ) -> EmbeddingResult:
        raise NotImplementedError

    @abstractmethod
    def get_model_information(self) -> ModelInfo:
        raise NotImplementedError
