import shutil
from datetime import datetime, timezone

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from app.core.config import get_settings
from app.core.errors import AiServiceError
from app.routers.pipeline import router as pipeline_router


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title=f"{settings.app_name} — AI & Audio Processing Service",
        version="1.0.0",
        description="FFmpeg audio engineering, Nigerian Speech Intelligence, provider-agnostic LLM/ASR/Embedding service.",
    )

    @app.exception_handler(AiServiceError)
    async def ai_service_error_handler(request: Request, exc: AiServiceError) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code,
            content={
                "statusCode": exc.status_code,
                "code": exc.code,
                "message": exc.message,
                "path": str(request.url.path),
                "timestamp": datetime.now(timezone.utc).isoformat(),
            },
        )

    @app.get("/health", tags=["Health"])
    async def health() -> dict[str, object]:
        cfg = get_settings()
        return {
            "status": "ok",
            "service": "ai-service",
            "appName": cfg.app_name,
            "ffmpegAvailable": shutil.which("ffmpeg") is not None,
            "ffprobeAvailable": shutil.which("ffprobe") is not None,
            "providers": {
                "asr": {"provider": cfg.asr_provider, "model": cfg.asr_model},
                "llm": {"provider": cfg.llm_provider, "model": cfg.llm_model},
                "embedding": {
                    "provider": cfg.embedding_provider,
                    "model": cfg.embedding_model,
                    "dimensions": cfg.embedding_dimensions,
                },
            },
        }

    app.include_router(pipeline_router)
    return app


app = create_app()
