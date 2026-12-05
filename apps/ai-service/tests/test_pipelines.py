import pytest

from app.core.config import Settings
from app.core.errors import QuotaExhaustedError, StructuredOutputError
from app.pipelines.assessment_pipeline import evaluate_student_answer, generate_quiz
from app.pipelines.lecture_intelligence import (
    generate_lecture_intelligence,
    generate_validated_json,
)
from app.pipelines.nigerian_speech import build_asr_vocabulary_prompt, normalize_transcript
from app.pipelines.rag_pipeline import answer_rag_question
from app.pipelines.transcript_merger import ChunkTranscriptInput, merge_chunk_transcripts
from app.providers.base import LanguageModelProvider, LlmResult, ModelInfo
from app.providers.mock_providers import MockLlmProvider
from app.providers.registry import ProviderRegistry
from app.schemas.contracts import (
    ConciseSummarySchema,
    EvaluateAnswerRequest,
    GenerateQuizRequest,
    LectureIntelligenceRequest,
    NoisySection,
    NormalizeTranscriptRequest,
    RagAskRequest,
    RetrievedChunkInput,
    TranscriptSegmentSchema,
    UsageRecord,
)


@pytest.mark.unit
def test_transcript_merging_deduplicates_overlaps_and_preserves_timestamps() -> None:
    chunk0 = ChunkTranscriptInput(
        chunk_index=0,
        start_offset_seconds=0.0,
        segments=[
            TranscriptSegmentSchema(
                segment_index=0,
                chunk_index=0,
                start_seconds=0.0,
                end_seconds=5.0,
                text="Good morning class today we discuss recursion.",
                confidence=0.92,
            ),
            TranscriptSegmentSchema(
                segment_index=1,
                chunk_index=0,
                start_seconds=5.0,
                end_seconds=12.0,
                text="Recursion na when function dey call itself until base case.",
                confidence=0.88,
            ),
        ],
    )
    chunk1 = ChunkTranscriptInput(
        chunk_index=1,
        start_offset_seconds=10.0,
        segments=[
            TranscriptSegmentSchema(
                segment_index=0,
                chunk_index=1,
                start_seconds=0.0,
                end_seconds=4.0,
                text="function dey call itself until base case. Next we study binary trees.",
                confidence=0.89,
            ),
            TranscriptSegmentSchema(
                segment_index=1,
                chunk_index=1,
                start_seconds=4.0,
                end_seconds=9.0,
                text="The assignment wey I give una is due Friday.",
                confidence=0.85,
            ),
        ],
    )

    full_text, merged = merge_chunk_transcripts(
        [chunk1, chunk0],  # Intentionally unsorted input
        noisy_sections=[NoisySection(start_seconds=14.0, end_seconds=18.0, reason="Background noise")],
    )

    assert len(merged) == 4
    assert merged[0].start_seconds == 0.0
    assert merged[2].start_seconds == 10.0
    assert merged[2].text == "Next we study binary trees."
    assert merged[3].start_seconds == 14.0
    assert merged[3].is_uncertain is True
    assert "function dey call itself until base case" in full_text
    assert full_text.count("function dey call itself") == 1


@pytest.mark.unit
@pytest.mark.asyncio
async def test_nigerian_speech_normalization_preserves_verbatim_original() -> None:
    registry = ProviderRegistry(Settings(ASR_PROVIDER="mock", LLM_PROVIDER="mock", EMBEDDING_PROVIDER="mock"))
    prompt = build_asr_vocabulary_prompt("CSC201", ["Recursion", "Binary Tree"])
    assert prompt and "CSC201" in prompt and "Recursion" in prompt

    original_segments = [
        TranscriptSegmentSchema(
            segment_index=0,
            start_seconds=0.0,
            end_seconds=8.0,
            text="Recursion na when function dey call itself until e reach base case.",
            confidence=0.87,
        ),
        TranscriptSegmentSchema(
            segment_index=1,
            start_seconds=8.0,
            end_seconds=15.0,
            text="The assignment wey I give una is due Friday.",
            confidence=0.51,
            is_uncertain=True,
            uncertainty_reason="Low confidence",
        ),
    ]

    result = await normalize_transcript(
        registry,
        NormalizeTranscriptRequest(
            lecture_id="lec-1",
            course_code="CSC201",
            course_title="Data Structures",
            vocabulary=["Recursion", "Base Case"],
            segments=original_segments,
        ),
    )

    # Original transcript must remain completely unchanged
    assert result.segments[0].original_text == "Recursion na when function dey call itself until e reach base case."
    assert "function calls itself" in result.segments[0].clean_text
    assert result.segments[1].original_text == "The assignment wey I give una is due Friday."
    assert result.uncertain_segment_indices == [1]
    assert len(result.operations) >= 1


class _FlakyJsonLlm(LanguageModelProvider):
    """Returns invalid JSON first, then valid JSON on retry."""

    def __init__(self, fail_forever: bool = False):
        self.calls = 0
        self.fail_forever = fail_forever

    def get_model_information(self) -> ModelInfo:
        return ModelInfo(provider="test-flaky", model="flaky-1", access_type="mock_test_adapter")

    async def generate(self, system_prompt: str, user_prompt: str, *, operation_type: str = "llm.generate", temperature: float = 0.2) -> LlmResult:
        return await self.generate_structured(system_prompt, user_prompt, operation_type=operation_type)

    async def generate_structured(self, system_prompt: str, user_prompt: str, *, operation_type: str = "llm.generate_structured", temperature: float = 0.1, schema_hint=None) -> LlmResult:
        self.calls += 1
        usage = UsageRecord(
            provider="test-flaky",
            model="flaky-1",
            operation_type=operation_type,
            processing_duration_ms=2,
            status="SUCCESS",
        )
        if self.fail_forever or self.calls == 1:
            return LlmResult(text="{bad json", parsed_json={"incomplete": True}, provider="test-flaky", model="flaky-1", usage=usage)
        return LlmResult(
            text="{}",
            parsed_json={
                "lecture_overview": "Valid summary overview after retry.",
                "main_concepts": ["Recursion"],
                "important_definitions": [],
                "key_takeaways": ["Always define a base case."],
                "important_instructions": [],
                "topics_to_revise": ["Recursion"],
            },
            provider="test-flaky",
            model="flaky-1",
            usage=usage,
        )


@pytest.mark.unit
@pytest.mark.asyncio
async def test_structured_output_validation_retries_and_rejects_persistent_invalid_json() -> None:
    flaky = _FlakyJsonLlm(fail_forever=False)
    registry = ProviderRegistry(Settings(ASR_PROVIDER="mock", LLM_PROVIDER="mock", EMBEDDING_PROVIDER="mock"), llm_provider=flaky)
    summary, _, _, _ = await generate_validated_json(
        registry,
        ConciseSummarySchema,
        system_prompt="sys",
        user_prompt="usr",
        operation_type="lecture.concise_summary",
        max_schema_retries=2,
    )
    assert flaky.calls == 2
    assert summary.main_concepts == ["Recursion"]

    always_bad = _FlakyJsonLlm(fail_forever=True)
    bad_registry = ProviderRegistry(Settings(ASR_PROVIDER="mock", LLM_PROVIDER="mock", EMBEDDING_PROVIDER="mock"), llm_provider=always_bad)
    with pytest.raises(StructuredOutputError):
        await generate_validated_json(
            bad_registry,
            ConciseSummarySchema,
            system_prompt="sys",
            user_prompt="usr",
            operation_type="lecture.concise_summary",
            max_schema_retries=1,
        )


class _QuotaExhaustedLlm(LanguageModelProvider):
    def get_model_information(self) -> ModelInfo:
        return ModelInfo(provider="primary-exhausted", model="primary-1")

    async def generate(self, system_prompt: str, user_prompt: str, *, operation_type: str = "llm.generate", temperature: float = 0.2) -> LlmResult:
        raise QuotaExhaustedError("Daily quota reached", "primary-exhausted", "primary-1")

    async def generate_structured(self, system_prompt: str, user_prompt: str, *, operation_type: str = "llm.generate_structured", temperature: float = 0.1, schema_hint=None) -> LlmResult:
        raise QuotaExhaustedError("Daily quota reached", "primary-exhausted", "primary-1")


@pytest.mark.unit
@pytest.mark.asyncio
async def test_provider_quota_exhaustion_triggers_audited_fallback() -> None:
    registry = ProviderRegistry(
        Settings(ASR_PROVIDER="mock", LLM_PROVIDER="mock", EMBEDDING_PROVIDER="mock"),
        llm_provider=_QuotaExhaustedLlm(),
        llm_fallback=MockLlmProvider(model="mock-fallback-v1"),
    )
    res = await registry.generate_structured("sys", "usr", operation_type="lecture.concise_summary")
    assert res.provider == "mock"
    assert res.model == "mock-fallback-v1"
    assert res.usage is not None
    assert res.usage.was_fallback is True


@pytest.mark.unit
@pytest.mark.asyncio
async def test_rag_source_attribution_and_insufficient_context_handling() -> None:
    registry = ProviderRegistry(Settings(ASR_PROVIDER="mock", LLM_PROVIDER="mock", EMBEDDING_PROVIDER="mock"))
    chunks = [
        RetrievedChunkInput(
            lecture_id="lec-001",
            lecture_title="Data Structures Week 1",
            course_id="course-csc201",
            segment_id="seg-1",
            content="Recursion is a programming technique in which a function calls itself until it reaches a base case.",
            start_seconds=1240.0,
            end_seconds=1260.0,
            topic="Introduction to Recursion",
            similarity=0.88,
        )
    ]

    # Grounded question
    grounded_res = await answer_rag_question(
        registry,
        RagAskRequest(question="What did the lecturer say about recursion?", retrieved_chunks=chunks),
    )
    assert grounded_res.grounded is True
    assert grounded_res.insufficient_context is False
    assert len(grounded_res.sources) == 1
    assert grounded_res.sources[0].lecture_id == "lec-001"
    assert grounded_res.sources[0].timestamp == 1240.0

    # Insufficient context (below similarity threshold)
    low_sim_res = await answer_rag_question(
        registry,
        RagAskRequest(
            question="What did the lecturer say about quantum cryptography?",
            retrieved_chunks=[chunks[0].model_copy(update={"similarity": 0.05})],
        ),
    )
    assert low_sim_res.grounded is False
    assert low_sim_res.insufficient_context is True
    assert low_sim_res.sources == []


class _HallucinatingCitationLlm(LanguageModelProvider):
    """Claims grounded=True but cites a non-existent chunk index 99."""

    def get_model_information(self) -> ModelInfo:
        return ModelInfo(provider="hallucinator", model="bad-cite")

    async def generate(self, system_prompt: str, user_prompt: str, *, operation_type: str = "llm.generate", temperature: float = 0.2) -> LlmResult:
        return await self.generate_structured(system_prompt, user_prompt, operation_type=operation_type)

    async def generate_structured(self, system_prompt: str, user_prompt: str, *, operation_type: str = "llm.generate_structured", temperature: float = 0.1, schema_hint=None) -> LlmResult:
        usage = UsageRecord(provider="hallucinator", model="bad-cite", operation_type=operation_type, processing_duration_ms=1, status="SUCCESS")
        return LlmResult(
            text="{}",
            parsed_json={
                "answer": "The lecturer definitely talked about Mars colonization.",
                "general_explanation": None,
                "grounded": True,
                "insufficient_context": False,
                "cited_chunk_indices": [99],
            },
            provider="hallucinator",
            model="bad-cite",
            usage=usage,
        )


@pytest.mark.unit
@pytest.mark.asyncio
async def test_rag_hallucination_guard_blocks_fabricated_citations() -> None:
    registry = ProviderRegistry(
        Settings(ASR_PROVIDER="mock", LLM_PROVIDER="mock", EMBEDDING_PROVIDER="mock"),
        llm_provider=_HallucinatingCitationLlm(),
    )
    res = await answer_rag_question(
        registry,
        RagAskRequest(
            question="Did the lecturer discuss Mars?",
            retrieved_chunks=[
                RetrievedChunkInput(
                    lecture_id="lec-1",
                    course_id="c-1",
                    content="Recursion calls itself.",
                    start_seconds=10.0,
                    end_seconds=20.0,
                    similarity=0.7,
                )
            ],
        ),
    )
    assert res.grounded is False
    assert res.insufficient_context is True
    assert res.sources == []


@pytest.mark.unit
@pytest.mark.asyncio
async def test_lecture_intelligence_quiz_and_answer_evaluation() -> None:
    registry = ProviderRegistry(Settings(ASR_PROVIDER="mock", LLM_PROVIDER="mock", EMBEDDING_PROVIDER="mock"))
    segments = [
        TranscriptSegmentSchema(segment_index=0, start_seconds=0.0, end_seconds=15.0, text="Recursion is when a function calls itself until reaching a base case."),
        TranscriptSegmentSchema(segment_index=1, start_seconds=15.0, end_seconds=30.0, text="Assignment 2 is due Friday on the UI DLC portal."),
    ]
    intel = await generate_lecture_intelligence(
        registry,
        LectureIntelligenceRequest(
            lecture_id="lec-1",
            course_code="CSC201",
            course_title="Data Structures",
            lecture_title="Week 1: Recursion",
            segments=segments,
        ),
    )
    assert len(intel.detailed_notes.major_topics) >= 1
    assert len(intel.concise_summary.main_concepts) >= 1
    assert len(intel.extraction.announcements) >= 1
    assert len(intel.extraction.assignments) >= 1

    quiz = await generate_quiz(
        registry,
        GenerateQuizRequest(lecture_id="lec-1", lecture_title="Week 1: Recursion", course_code="CSC201", segments=segments, count=4),
    )
    assert len(quiz.questions) == 4
    assert {q.question_type for q in quiz.questions} == {"MCQ", "TRUE_FALSE", "SHORT_ANSWER", "EXPLANATORY"}
    assert all(q.source_timestamp is not None for q in quiz.questions)

    eval_ok = await evaluate_student_answer(
        registry,
        EvaluateAnswerRequest(
            question="What stops infinite recursion?",
            question_type="SHORT_ANSWER",
            correct_answer="A base case",
            student_answer="A base case stops it",
            topic="Recursion",
        ),
    )
    assert eval_ok.is_correct is True
    assert eval_ok.revision_topics == []

    eval_wrong = await evaluate_student_answer(
        registry,
        EvaluateAnswerRequest(
            question="What stops infinite recursion?",
            question_type="SHORT_ANSWER",
            correct_answer="A base case",
            student_answer="Random memory",
            topic="Recursion",
        ),
    )
    assert eval_wrong.is_correct is False
    assert "Recursion" in eval_wrong.revision_topics
