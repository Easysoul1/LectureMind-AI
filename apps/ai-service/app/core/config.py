from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=("../../.env", ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = Field(default="LectureMind AI", alias="APP_NAME")
    ai_service_port: int = Field(default=8000, alias="AI_SERVICE_PORT")
    ai_service_internal_token: str = Field(default="", alias="AI_SERVICE_INTERNAL_TOKEN")

    # Audio & limit settings
    max_upload_size_mb: int = Field(default=250, alias="MAX_UPLOAD_SIZE_MB")
    max_lecture_duration_seconds: int = Field(default=9000, alias="MAX_LECTURE_DURATION_SECONDS")
    audio_chunk_duration_seconds: int = Field(default=360, alias="AUDIO_CHUNK_DURATION_SECONDS")
    audio_chunk_overlap_seconds: int = Field(default=15, alias="AUDIO_CHUNK_OVERLAP_SECONDS")
    asr_max_chunk_bytes: int = Field(default=24 * 1024 * 1024, alias="ASR_MAX_CHUNK_BYTES")

    # Provider timeout & retry settings
    provider_timeout_seconds: float = Field(default=60.0, alias="AI_PROVIDER_TIMEOUT_SECONDS")
    provider_max_retries: int = Field(default=3, alias="AI_PROVIDER_MAX_RETRIES")
    llm_schema_retry_attempts: int = Field(default=2, alias="LLM_SCHEMA_RETRY_ATTEMPTS")

    # Provider selection
    asr_provider: str = Field(default="mock", alias="ASR_PROVIDER")
    asr_model: str = Field(default="whisper-large-v3", alias="ASR_MODEL")
    asr_fallback_provider: str = Field(default="", alias="ASR_FALLBACK_PROVIDER")
    asr_fallback_model: str = Field(default="", alias="ASR_FALLBACK_MODEL")

    llm_provider: str = Field(default="mock", alias="LLM_PROVIDER")
    llm_model: str = Field(default="gemini-3.8-flash", alias="LLM_MODEL")
    llm_fallback_provider: str = Field(default="", alias="LLM_FALLBACK_PROVIDER")
    llm_fallback_model: str = Field(default="", alias="LLM_FALLBACK_MODEL")

    embedding_provider: str = Field(default="mock", alias="EMBEDDING_PROVIDER")
    embedding_model: str = Field(default="gemini-embedding-001", alias="EMBEDDING_MODEL")
    embedding_dimensions: int = Field(default=768, alias="EMBEDDING_DIMENSIONS")

    # API Keys (server-side only)
    groq_api_key: str = Field(default="", alias="GROQ_API_KEY")
    gemini_api_key: str = Field(default="", alias="GEMINI_API_KEY")

    # Local working directory for processed audio
    local_storage_path: str = Field(default="./storage", alias="LOCAL_STORAGE_PATH")


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
