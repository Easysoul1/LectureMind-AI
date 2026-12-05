from typing import Optional


class AiServiceError(Exception):
    """Base error for AI & Audio service."""

    def __init__(self, message: str, code: str = "AI_SERVICE_ERROR", status_code: int = 500):
        super().__init__(message)
        self.message = message
        self.code = code
        self.status_code = status_code


class AudioProcessingError(AiServiceError):
    """Raised when media validation, extraction, or chunking fails."""

    def __init__(self, message: str, code: str = "AUDIO_PROCESSING_ERROR", status_code: int = 422):
        super().__init__(message=message, code=code, status_code=status_code)


class ProviderError(AiServiceError):
    """Base exception for external AI provider failures."""

    def __init__(
        self,
        message: str,
        provider: str,
        model: str,
        code: str = "PROVIDER_ERROR",
        status_code: int = 502,
        retryable: bool = False,
        retry_after_seconds: Optional[float] = None,
    ):
        super().__init__(message=message, code=code, status_code=status_code)
        self.provider = provider
        self.model = model
        self.retryable = retryable
        self.retry_after_seconds = retry_after_seconds


class RateLimitError(ProviderError):
    def __init__(
        self,
        message: str,
        provider: str,
        model: str,
        retry_after_seconds: Optional[float] = None,
    ):
        super().__init__(
            message=message,
            provider=provider,
            model=model,
            code="PROVIDER_RATE_LIMITED",
            status_code=429,
            retryable=True,
            retry_after_seconds=retry_after_seconds,
        )


class QuotaExhaustedError(ProviderError):
    def __init__(self, message: str, provider: str, model: str):
        super().__init__(
            message=message,
            provider=provider,
            model=model,
            code="PROVIDER_QUOTA_EXHAUSTED",
            status_code=429,
            retryable=False,
        )


class ProviderTimeoutError(ProviderError):
    def __init__(self, message: str, provider: str, model: str):
        super().__init__(
            message=message,
            provider=provider,
            model=model,
            code="PROVIDER_TIMEOUT",
            status_code=504,
            retryable=True,
        )


class ProviderAuthError(ProviderError):
    def __init__(self, message: str, provider: str, model: str):
        super().__init__(
            message=message,
            provider=provider,
            model=model,
            code="PROVIDER_AUTH_ERROR",
            status_code=401,
            retryable=False,
        )


class RetryableProviderError(ProviderError):
    def __init__(self, message: str, provider: str, model: str):
        super().__init__(
            message=message,
            provider=provider,
            model=model,
            code="PROVIDER_TRANSIENT_ERROR",
            status_code=503,
            retryable=True,
        )


class NonRetryableProviderError(ProviderError):
    def __init__(self, message: str, provider: str, model: str, status_code: int = 400):
        super().__init__(
            message=message,
            provider=provider,
            model=model,
            code="PROVIDER_REQUEST_ERROR",
            status_code=status_code,
            retryable=False,
        )


class StructuredOutputError(AiServiceError):
    """Raised when an LLM fails to return schema-valid JSON after retries."""

    def __init__(self, message: str, provider: str, model: str):
        super().__init__(message=message, code="INVALID_STRUCTURED_OUTPUT", status_code=502)
        self.provider = provider
        self.model = model
