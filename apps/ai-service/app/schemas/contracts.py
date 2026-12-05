from typing import Any, Literal, Optional

from pydantic import BaseModel, Field


class UsageRecord(BaseModel):
    """Telemetry record for every AI operation. Never invents unavailable values."""

    provider: str
    model: str
    model_version: Optional[str] = None
    operation_type: str
    input_tokens: Optional[int] = None
    output_tokens: Optional[int] = None
    audio_duration_seconds: Optional[float] = None
    processing_duration_ms: int
    status: Literal["SUCCESS", "FAILED"]
    estimated_cost_usd: Optional[float] = None
    was_fallback: bool = False
    failure_reason: Optional[str] = None


# ---------------------------------------------------------------------------
# Audio Processing Schemas
# ---------------------------------------------------------------------------


class NoisySection(BaseModel):
    start_seconds: float
    end_seconds: float
    reason: str


class AudioChunkInfo(BaseModel):
    chunk_index: int
    file_path: str
    start_offset_seconds: float
    end_offset_seconds: float
    duration_seconds: float
    size_bytes: int


class AudioPrepareRequest(BaseModel):
    lecture_id: str
    input_file_path: str
    output_dir: str
    chunk_duration_seconds: Optional[int] = Field(default=None, ge=10, le=1200)
    chunk_overlap_seconds: Optional[int] = Field(default=None, ge=0, le=60)
    normalize_volume: bool = True


class AudioPrepareResponse(BaseModel):
    lecture_id: str
    original_file_path: str
    processed_audio_path: str
    was_video: bool
    duration_seconds: float
    sample_rate: int
    channels: int
    mean_volume_db: Optional[float] = None
    max_volume_db: Optional[float] = None
    noisy_sections: list[NoisySection] = Field(default_factory=list)
    chunks: list[AudioChunkInfo]


# ---------------------------------------------------------------------------
# ASR & Transcript Schemas
# ---------------------------------------------------------------------------


class TranscriptSegmentSchema(BaseModel):
    segment_index: int = 0
    chunk_index: Optional[int] = None
    start_seconds: float = Field(ge=0.0)
    end_seconds: float = Field(ge=0.0)
    text: str
    speaker_label: Optional[str] = None
    confidence: Optional[float] = Field(default=None, ge=0.0, le=1.0)
    is_uncertain: bool = False
    uncertainty_reason: Optional[str] = None


class TranscribeChunksRequest(BaseModel):
    lecture_id: str
    course_code: str = ""
    vocabulary: list[str] = Field(default_factory=list)
    language_hint: Optional[str] = "en"
    chunks: list[AudioChunkInfo]
    noisy_sections: list[NoisySection] = Field(default_factory=list)


class TranscribeChunksResponse(BaseModel):
    lecture_id: str
    full_text: str
    segments: list[TranscriptSegmentSchema]
    provider: str
    model: str
    processing_version: str = "1.0"
    usage_records: list[UsageRecord] = Field(default_factory=list)


# ---------------------------------------------------------------------------
# Nigerian Speech Intelligence (Normalization) Schemas
# ---------------------------------------------------------------------------


class NormalizationOperation(BaseModel):
    segment_index: int
    original_excerpt: str
    normalized_excerpt: str
    operation_type: str
    preserved_meaning: bool = True


class NormalizedSegmentSchema(BaseModel):
    segment_index: int
    start_seconds: float
    end_seconds: float
    original_text: str
    clean_text: str
    speaker_label: Optional[str] = None
    confidence: Optional[float] = None
    is_uncertain: bool = False
    uncertainty_reason: Optional[str] = None


class NormalizeTranscriptRequest(BaseModel):
    lecture_id: str
    course_code: str = ""
    course_title: str = ""
    vocabulary: list[str] = Field(default_factory=list)
    segments: list[TranscriptSegmentSchema]


class NormalizeTranscriptResponse(BaseModel):
    lecture_id: str
    original_full_text: str
    clean_full_text: str
    segments: list[NormalizedSegmentSchema]
    operations: list[NormalizationOperation] = Field(default_factory=list)
    uncertain_segment_indices: list[int] = Field(default_factory=list)
    provider: str
    model: str
    processing_version: str = "1.0"
    usage: UsageRecord


# ---------------------------------------------------------------------------
# Lecture Intelligence Schemas (Strict Structured JSON)
# ---------------------------------------------------------------------------


class LectureTopicSchema(BaseModel):
    order_index: int = Field(ge=0)
    title: str = Field(min_length=1)
    description: str = Field(min_length=1)
    start_seconds: float = Field(ge=0.0)
    end_seconds: float = Field(ge=0.0)


class DefinitionSchema(BaseModel):
    term: str = Field(min_length=1)
    definition: str = Field(min_length=1)
    timestamp_seconds: Optional[float] = Field(default=None, ge=0.0)


class DetailedTopicSection(BaseModel):
    title: str = Field(min_length=1)
    subtopics: list[str] = Field(default_factory=list)
    explanation: str = Field(min_length=1)
    examples: list[str] = Field(default_factory=list)
    timestamp_seconds: Optional[float] = Field(default=None, ge=0.0)


class AnnouncementSchema(BaseModel):
    content: str = Field(min_length=1)
    verbatim_excerpt: Optional[str] = None
    timestamp_seconds: Optional[float] = Field(default=None, ge=0.0)


class AssignmentSchema(BaseModel):
    title: str = Field(min_length=1)
    instructions: str = Field(min_length=1)
    due_date_stated: Optional[str] = None
    timestamp_seconds: Optional[float] = Field(default=None, ge=0.0)


class DetailedNotesSchema(BaseModel):
    """Comprehensive academic notes covering all 12 required elements."""

    lecture_overview: str = Field(min_length=10)
    learning_objectives: list[str] = Field(min_length=1)
    major_topics: list[DetailedTopicSection] = Field(min_length=1)
    definitions: list[DefinitionSchema] = Field(default_factory=list)
    lecturer_examples: list[str] = Field(default_factory=list)
    important_observations: list[str] = Field(default_factory=list)
    concept_relationships: list[str] = Field(default_factory=list)
    important_announcements: list[str] = Field(default_factory=list)
    assignment_instructions: list[str] = Field(default_factory=list)
    conclusion: str = Field(min_length=10)


class ConciseSummarySchema(BaseModel):
    """Independent revision-oriented concise summary covering all 6 required elements."""

    lecture_overview: str = Field(min_length=10)
    main_concepts: list[str] = Field(min_length=1)
    important_definitions: list[DefinitionSchema] = Field(default_factory=list)
    key_takeaways: list[str] = Field(min_length=1)
    important_instructions: list[str] = Field(default_factory=list)
    topics_to_revise: list[str] = Field(min_length=1)


class AcademicExtractionSchema(BaseModel):
    topics: list[LectureTopicSchema] = Field(min_length=1)
    definitions: list[DefinitionSchema] = Field(default_factory=list)
    key_concepts: list[str] = Field(default_factory=list)
    examples: list[str] = Field(default_factory=list)
    learning_objectives: list[str] = Field(default_factory=list)
    announcements: list[AnnouncementSchema] = Field(default_factory=list)
    assignments: list[AssignmentSchema] = Field(default_factory=list)
    important_dates: list[str] = Field(default_factory=list)
    revision_topics: list[str] = Field(default_factory=list)


class LectureIntelligenceRequest(BaseModel):
    lecture_id: str
    course_code: str = ""
    course_title: str = ""
    lecture_title: str
    segments: list[TranscriptSegmentSchema]


class LectureIntelligenceResponse(BaseModel):
    lecture_id: str
    detailed_notes: DetailedNotesSchema
    concise_summary: ConciseSummarySchema
    extraction: AcademicExtractionSchema
    provider: str
    model: str
    processing_version: str = "1.0"
    usage_records: list[UsageRecord] = Field(default_factory=list)


# ---------------------------------------------------------------------------
# Embedding & RAG Schemas
# ---------------------------------------------------------------------------


class EmbedRequest(BaseModel):
    texts: list[str] = Field(min_length=1)


class EmbedResponse(BaseModel):
    embeddings: list[list[float]]
    dimensions: int
    provider: str
    model: str
    usage: UsageRecord


class RetrievedChunkInput(BaseModel):
    lecture_id: str
    lecture_title: str = ""
    course_id: str
    segment_id: Optional[str] = None
    source_type: str = "TRANSCRIPT_SEGMENT"
    content: str
    start_seconds: float = 0.0
    end_seconds: float = 0.0
    topic: Optional[str] = None
    similarity: float = Field(ge=-1.0, le=1.0)


class RagAskRequest(BaseModel):
    question: str = Field(min_length=2)
    retrieved_chunks: list[RetrievedChunkInput] = Field(default_factory=list)
    allow_general_knowledge_distinction: bool = True
    min_similarity_threshold: float = 0.2


class SourceCitation(BaseModel):
    lecture_id: str
    lecture_title: Optional[str] = None
    segment_id: Optional[str] = None
    timestamp: float
    topic: Optional[str] = None
    excerpt: Optional[str] = None


class RagAskResponse(BaseModel):
    answer: str
    general_explanation: Optional[str] = None
    sources: list[SourceCitation] = Field(default_factory=list)
    grounded: bool
    insufficient_context: bool = False
    provider: str
    model: str
    usage: Optional[UsageRecord] = None


# ---------------------------------------------------------------------------
# Assessment & Catch-up Schemas
# ---------------------------------------------------------------------------


class QuizQuestionSchema(BaseModel):
    question_type: Literal["MCQ", "TRUE_FALSE", "SHORT_ANSWER", "EXPLANATORY"]
    question: str = Field(min_length=5)
    options: list[str] = Field(default_factory=list)
    correct_answer: str = Field(min_length=1)
    explanation: str = Field(min_length=5)
    topic: Optional[str] = None
    source_timestamp: Optional[float] = Field(default=None, ge=0.0)


class GenerateQuizRequest(BaseModel):
    lecture_id: str
    lecture_title: str
    course_code: str = ""
    segments: list[TranscriptSegmentSchema]
    count: int = Field(default=6, ge=2, le=20)


class GenerateQuizResponse(BaseModel):
    lecture_id: str
    questions: list[QuizQuestionSchema]
    provider: str
    model: str
    usage: UsageRecord


class FlashcardSchema(BaseModel):
    front: str = Field(min_length=3)
    back: str = Field(min_length=3)
    topic: Optional[str] = None
    source_timestamp: Optional[float] = Field(default=None, ge=0.0)


class GenerateFlashcardsRequest(BaseModel):
    lecture_id: str
    lecture_title: str
    segments: list[TranscriptSegmentSchema]
    count: int = Field(default=6, ge=2, le=25)


class GenerateFlashcardsResponse(BaseModel):
    lecture_id: str
    flashcards: list[FlashcardSchema]
    provider: str
    model: str
    usage: UsageRecord


class EvaluateAnswerRequest(BaseModel):
    question: str
    question_type: str
    correct_answer: str
    student_answer: str
    topic: Optional[str] = None
    lecture_context: str = ""


class EvaluateAnswerResponse(BaseModel):
    is_correct: bool
    score: float = Field(ge=0.0, le=1.0)
    feedback: str
    revision_topics: list[str] = Field(default_factory=list)
    provider: str
    model: str
    usage: UsageRecord


class CatchUpLectureInput(BaseModel):
    lecture_id: str
    title: str
    created_at: str
    summary_overview: str
    topics: list[str] = Field(default_factory=list)
    assignments: list[str] = Field(default_factory=list)


class CatchUpRequest(BaseModel):
    course_id: str
    course_code: str
    course_title: str
    lectures: list[CatchUpLectureInput]


class ConceptNodeRelation(BaseModel):
    from_concept: str
    to_concept: str
    relationship: str


class CatchUpReportSchema(BaseModel):
    course_code: str
    course_title: str
    lecture_summaries: list[dict[str, Any]]
    key_topics: list[str]
    lecture_relationships: list[str]
    missing_foundations_to_review: list[str]
    recommended_learning_order: list[dict[str, Any]]
    assignments_to_complete: list[dict[str, Any]]
    knowledge_map: list[ConceptNodeRelation] = Field(default_factory=list)
    provider: str = ""
    model: str = ""
    usage: Optional[UsageRecord] = None
