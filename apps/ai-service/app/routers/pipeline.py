from fastapi import APIRouter, Depends, Header, HTTPException

from app.audio.processor import AudioProcessor
from app.core.config import Settings, get_settings
from app.pipelines.assessment_pipeline import (
    evaluate_student_answer,
    generate_catchup_report,
    generate_flashcards,
    generate_quiz,
)
from app.pipelines.lecture_intelligence import generate_lecture_intelligence
from app.pipelines.nigerian_speech import build_asr_vocabulary_prompt, normalize_transcript
from app.pipelines.rag_pipeline import answer_rag_question
from app.pipelines.transcript_merger import ChunkTranscriptInput, merge_chunk_transcripts
from app.providers.registry import ProviderRegistry
from app.schemas.contracts import (
    AudioPrepareRequest,
    AudioPrepareResponse,
    CatchUpReportSchema,
    CatchUpRequest,
    EmbedRequest,
    EmbedResponse,
    EvaluateAnswerRequest,
    EvaluateAnswerResponse,
    GenerateFlashcardsRequest,
    GenerateFlashcardsResponse,
    GenerateQuizRequest,
    GenerateQuizResponse,
    LectureIntelligenceRequest,
    LectureIntelligenceResponse,
    NormalizeTranscriptRequest,
    NormalizeTranscriptResponse,
    RagAskRequest,
    RagAskResponse,
    TranscribeChunksRequest,
    TranscribeChunksResponse,
)

router = APIRouter(prefix="/v1", tags=["AI & Audio Pipeline"])


def verify_internal_token(
    x_internal_token: str | None = Header(default=None),
    settings: Settings = Depends(get_settings),
) -> None:
    if settings.ai_service_internal_token and x_internal_token != settings.ai_service_internal_token:
        raise HTTPException(status_code=401, detail="Invalid internal service token.")


def get_registry(settings: Settings = Depends(get_settings)) -> ProviderRegistry:
    return ProviderRegistry(settings)


@router.post(
    "/audio/prepare",
    response_model=AudioPrepareResponse,
    dependencies=[Depends(verify_internal_token)],
)
async def prepare_audio_endpoint(
    payload: AudioPrepareRequest,
    settings: Settings = Depends(get_settings),
) -> AudioPrepareResponse:
    processor = AudioProcessor(settings)
    return processor.prepare_audio(
        lecture_id=payload.lecture_id,
        input_file_path=payload.input_file_path,
        output_dir=payload.output_dir,
        chunk_duration_seconds=payload.chunk_duration_seconds,
        chunk_overlap_seconds=payload.chunk_overlap_seconds,
        normalize_volume=payload.normalize_volume,
    )


@router.post(
    "/asr/transcribe",
    response_model=TranscribeChunksResponse,
    dependencies=[Depends(verify_internal_token)],
)
async def transcribe_chunks_endpoint(
    payload: TranscribeChunksRequest,
    registry: ProviderRegistry = Depends(get_registry),
) -> TranscribeChunksResponse:
    prompt = build_asr_vocabulary_prompt(payload.course_code, payload.vocabulary)
    chunk_inputs: list[ChunkTranscriptInput] = []
    usage_records = []
    actual_provider = ""
    actual_model = ""

    for chunk in sorted(payload.chunks, key=lambda c: c.chunk_index):
        res = await registry.transcribe(
            chunk.file_path,
            prompt=prompt,
            language=payload.language_hint,
            chunk_index=chunk.chunk_index,
            chunk_duration_seconds=chunk.duration_seconds,
        )
        actual_provider = res.provider
        actual_model = res.model
        usage_records.append(res.usage)
        chunk_inputs.append(
            ChunkTranscriptInput(
                chunk_index=chunk.chunk_index,
                start_offset_seconds=chunk.start_offset_seconds,
                segments=res.segments,
            )
        )

    full_text, merged_segments = merge_chunk_transcripts(
        chunk_inputs,
        noisy_sections=payload.noisy_sections,
    )
    return TranscribeChunksResponse(
        lecture_id=payload.lecture_id,
        full_text=full_text,
        segments=merged_segments,
        provider=actual_provider,
        model=actual_model,
        usage_records=usage_records,
    )


@router.post(
    "/transcript/normalize",
    response_model=NormalizeTranscriptResponse,
    dependencies=[Depends(verify_internal_token)],
)
async def normalize_transcript_endpoint(
    payload: NormalizeTranscriptRequest,
    registry: ProviderRegistry = Depends(get_registry),
) -> NormalizeTranscriptResponse:
    return await normalize_transcript(registry, payload)


@router.post(
    "/lecture/intelligence",
    response_model=LectureIntelligenceResponse,
    dependencies=[Depends(verify_internal_token)],
)
async def lecture_intelligence_endpoint(
    payload: LectureIntelligenceRequest,
    settings: Settings = Depends(get_settings),
    registry: ProviderRegistry = Depends(get_registry),
) -> LectureIntelligenceResponse:
    return await generate_lecture_intelligence(
        registry,
        payload,
        max_schema_retries=settings.llm_schema_retry_attempts,
    )


@router.post(
    "/embeddings/generate",
    response_model=EmbedResponse,
    dependencies=[Depends(verify_internal_token)],
)
async def generate_embeddings_endpoint(
    payload: EmbedRequest,
    registry: ProviderRegistry = Depends(get_registry),
) -> EmbedResponse:
    res = await registry.generate_embeddings(payload.texts)
    return EmbedResponse(
        embeddings=res.vectors,
        dimensions=res.dimensions,
        provider=res.provider,
        model=res.model,
        usage=res.usage,
    )


@router.post(
    "/rag/ask",
    response_model=RagAskResponse,
    dependencies=[Depends(verify_internal_token)],
)
async def rag_ask_endpoint(
    payload: RagAskRequest,
    settings: Settings = Depends(get_settings),
    registry: ProviderRegistry = Depends(get_registry),
) -> RagAskResponse:
    return await answer_rag_question(
        registry,
        payload,
        max_schema_retries=settings.llm_schema_retry_attempts,
    )


@router.post(
    "/assessment/quiz",
    response_model=GenerateQuizResponse,
    dependencies=[Depends(verify_internal_token)],
)
async def generate_quiz_endpoint(
    payload: GenerateQuizRequest,
    settings: Settings = Depends(get_settings),
    registry: ProviderRegistry = Depends(get_registry),
) -> GenerateQuizResponse:
    return await generate_quiz(
        registry,
        payload,
        max_schema_retries=settings.llm_schema_retry_attempts,
    )


@router.post(
    "/assessment/flashcards",
    response_model=GenerateFlashcardsResponse,
    dependencies=[Depends(verify_internal_token)],
)
async def generate_flashcards_endpoint(
    payload: GenerateFlashcardsRequest,
    settings: Settings = Depends(get_settings),
    registry: ProviderRegistry = Depends(get_registry),
) -> GenerateFlashcardsResponse:
    return await generate_flashcards(
        registry,
        payload,
        max_schema_retries=settings.llm_schema_retry_attempts,
    )


@router.post(
    "/assessment/evaluate",
    response_model=EvaluateAnswerResponse,
    dependencies=[Depends(verify_internal_token)],
)
async def evaluate_answer_endpoint(
    payload: EvaluateAnswerRequest,
    settings: Settings = Depends(get_settings),
    registry: ProviderRegistry = Depends(get_registry),
) -> EvaluateAnswerResponse:
    return await evaluate_student_answer(
        registry,
        payload,
        max_schema_retries=settings.llm_schema_retry_attempts,
    )


@router.post(
    "/course/catch-up",
    response_model=CatchUpReportSchema,
    dependencies=[Depends(verify_internal_token)],
)
async def catchup_report_endpoint(
    payload: CatchUpRequest,
    settings: Settings = Depends(get_settings),
    registry: ProviderRegistry = Depends(get_registry),
) -> CatchUpReportSchema:
    return await generate_catchup_report(
        registry,
        payload,
        max_schema_retries=settings.llm_schema_retry_attempts,
    )
