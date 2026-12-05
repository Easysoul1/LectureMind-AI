import json
from typing import Type, TypeVar

from pydantic import BaseModel, ValidationError

from app.core.errors import StructuredOutputError
from app.providers.registry import ProviderRegistry
from app.schemas.contracts import (
    AcademicExtractionSchema,
    ConciseSummarySchema,
    DetailedNotesSchema,
    LectureIntelligenceRequest,
    LectureIntelligenceResponse,
    TranscriptSegmentSchema,
    UsageRecord,
)

SchemaT = TypeVar("SchemaT", bound=BaseModel)


def format_timestamped_transcript(segments: list[TranscriptSegmentSchema]) -> str:
    lines: list[str] = []
    for seg in segments:
        mins = int(seg.start_seconds // 60)
        secs = int(seg.start_seconds % 60)
        lines.append(f"[{mins:02d}:{secs:02d} | {seg.start_seconds:.1f}s] {seg.text}")
    return "\n".join(lines)


async def generate_validated_json(
    registry: ProviderRegistry,
    schema_cls: Type[SchemaT],
    *,
    system_prompt: str,
    user_prompt: str,
    operation_type: str,
    max_schema_retries: int = 2,
) -> tuple[SchemaT, str, str, list[UsageRecord]]:
    """
    Call the configured LLM provider and validate the parsed JSON against a strict Pydantic schema.
    Retries with explicit schema-validation error feedback if malformed or incomplete.
    Never saves invalid or incomplete AI output.
    """
    usages: list[UsageRecord] = []
    prompt = user_prompt
    last_error = "No valid JSON payload returned"
    last_provider = ""
    last_model = ""

    for attempt in range(max_schema_retries + 1):
        result = await registry.generate_structured(
            system_prompt=system_prompt,
            user_prompt=prompt,
            operation_type=operation_type,
            temperature=0.1,
        )
        last_provider = result.provider
        last_model = result.model
        if result.usage:
            usages.append(result.usage)

        if result.parsed_json is None:
            last_error = "Response was not valid JSON."
        else:
            try:
                validated = schema_cls.model_validate(result.parsed_json)
                return validated, result.provider, result.model, usages
            except ValidationError as exc:
                last_error = exc.json()

        if attempt < max_schema_retries:
            prompt = (
                f"{user_prompt}\n\n"
                f"PREVIOUS_OUTPUT_VALIDATION_ERROR:\n{last_error}\n"
                f"Return ONLY valid JSON strictly conforming to the required schema: "
                f"{json.dumps(schema_cls.model_json_schema())}"
            )

    raise StructuredOutputError(
        f"Failed to produce schema-valid JSON for {operation_type} after {max_schema_retries + 1} attempts: {last_error}",
        provider=last_provider,
        model=last_model,
    )


DETAILED_NOTES_SYSTEM_PROMPT = """You are an academic note-taking specialist for University of Ibadan Distance Learning students.
Generate comprehensive, faithful Detailed Lecture Notes from the timestamped transcript.
Do NOT fabricate missing lecture information or external claims not taught by the lecturer.
Return ONLY valid JSON matching DetailedNotesSchema:
{
  "lecture_overview": "string",
  "learning_objectives": ["string"],
  "major_topics": [
    {
      "title": "string",
      "subtopics": ["string"],
      "explanation": "string",
      "examples": ["string"],
      "timestamp_seconds": 0.0
    }
  ],
  "definitions": [{"term": "string", "definition": "string", "timestamp_seconds": 0.0}],
  "lecturer_examples": ["string"],
  "important_observations": ["string"],
  "concept_relationships": ["string"],
  "important_announcements": ["string"],
  "assignment_instructions": ["string"],
  "conclusion": "string"
}
"""

CONCISE_SUMMARY_SYSTEM_PROMPT = """You are generating an INDEPENDENT, revision-oriented Concise Summary directly from the lecture transcript.
It MUST be substantially shorter than comprehensive lecture notes while capturing high-yield revision points.
Do NOT invent facts not present in the transcript.
Return ONLY valid JSON matching ConciseSummarySchema:
{
  "lecture_overview": "string",
  "main_concepts": ["string"],
  "important_definitions": [{"term": "string", "definition": "string", "timestamp_seconds": 0.0}],
  "key_takeaways": ["string"],
  "important_instructions": ["string"],
  "topics_to_revise": ["string"]
}
"""

ACADEMIC_EXTRACTION_SYSTEM_PROMPT = """Extract structured academic metadata from the timestamped lecture transcript.
Preserve exact timestamps from the transcript. Never invent due dates—set due_date_stated to null if not explicitly spoken.
Return ONLY valid JSON matching AcademicExtractionSchema:
{
  "topics": [{"order_index": 0, "title": "string", "description": "string", "start_seconds": 0.0, "end_seconds": 30.0}],
  "definitions": [{"term": "string", "definition": "string", "timestamp_seconds": 0.0}],
  "key_concepts": ["string"],
  "examples": ["string"],
  "learning_objectives": ["string"],
  "announcements": [{"content": "string", "verbatim_excerpt": "string or null", "timestamp_seconds": 0.0}],
  "assignments": [{"title": "string", "instructions": "string", "due_date_stated": "string or null", "timestamp_seconds": 0.0}],
  "important_dates": ["string"],
  "revision_topics": ["string"]
}
"""


async def generate_lecture_intelligence(
    registry: ProviderRegistry,
    request: LectureIntelligenceRequest,
    max_schema_retries: int = 2,
) -> LectureIntelligenceResponse:
    transcript_block = format_timestamped_transcript(request.segments)
    base_user_prompt = (
        f"COURSE: {request.course_code} - {request.course_title}\n"
        f"LECTURE_TITLE: {request.lecture_title}\n"
        f"TIMESTAMPED_TRANSCRIPT:\n{transcript_block}"
    )

    all_usages: list[UsageRecord] = []

    detailed_notes, provider, model, notes_usage = await generate_validated_json(
        registry,
        DetailedNotesSchema,
        system_prompt=DETAILED_NOTES_SYSTEM_PROMPT,
        user_prompt=base_user_prompt,
        operation_type="lecture.detailed_notes",
        max_schema_retries=max_schema_retries,
    )
    all_usages.extend(notes_usage)

    concise_summary, _, _, summary_usage = await generate_validated_json(
        registry,
        ConciseSummarySchema,
        system_prompt=CONCISE_SUMMARY_SYSTEM_PROMPT,
        user_prompt=base_user_prompt,
        operation_type="lecture.concise_summary",
        max_schema_retries=max_schema_retries,
    )
    all_usages.extend(summary_usage)

    extraction, _, _, extraction_usage = await generate_validated_json(
        registry,
        AcademicExtractionSchema,
        system_prompt=ACADEMIC_EXTRACTION_SYSTEM_PROMPT,
        user_prompt=base_user_prompt,
        operation_type="lecture.academic_extraction",
        max_schema_retries=max_schema_retries,
    )
    all_usages.extend(extraction_usage)

    return LectureIntelligenceResponse(
        lecture_id=request.lecture_id,
        detailed_notes=detailed_notes,
        concise_summary=concise_summary,
        extraction=extraction,
        provider=provider,
        model=model,
        usage_records=all_usages,
    )
