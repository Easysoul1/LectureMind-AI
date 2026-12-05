import json
from typing import Any

from pydantic import BaseModel, Field

from app.pipelines.lecture_intelligence import (
    format_timestamped_transcript,
    generate_validated_json,
)
from app.providers.registry import ProviderRegistry
from app.schemas.contracts import (
    CatchUpReportSchema,
    CatchUpRequest,
    ConceptNodeRelation,
    EvaluateAnswerRequest,
    EvaluateAnswerResponse,
    FlashcardSchema,
    GenerateFlashcardsRequest,
    GenerateFlashcardsResponse,
    GenerateQuizRequest,
    GenerateQuizResponse,
    QuizQuestionSchema,
)

QUIZ_SYSTEM_PROMPT = """Generate university-level practice questions grounded strictly in the provided lecture transcript.
Include a mix of MCQ, TRUE_FALSE, SHORT_ANSWER, and EXPLANATORY questions.
Every question must reference a valid source_timestamp from the transcript.
Return ONLY valid JSON:
{
  "questions": [
    {
      "question_type": "MCQ | TRUE_FALSE | SHORT_ANSWER | EXPLANATORY",
      "question": "string",
      "options": ["string"],
      "correct_answer": "string",
      "explanation": "string",
      "topic": "string",
      "source_timestamp": 0.0
    }
  ]
}
"""

FLASHCARDS_SYSTEM_PROMPT = """Generate concise revision flashcards from key concepts and definitions explicitly taught in the lecture.
Attach source_timestamp for every flashcard.
Return ONLY valid JSON:
{
  "flashcards": [
    {"front": "string", "back": "string", "topic": "string", "source_timestamp": 0.0}
  ]
}
"""

EVALUATE_SYSTEM_PROMPT = """Evaluate the student's answer against the expected lecture-grounded answer.
Be fair to paraphrasing while checking factual accuracy. Identify revision_topics when incorrect or incomplete.
Return ONLY valid JSON:
{
  "is_correct": true,
  "score": 1.0,
  "feedback": "string",
  "revision_topics": ["string"]
}
"""

CATCHUP_SYSTEM_PROMPT = """Generate a Course Catch-Up Report for a University of Ibadan Distance Learning student who missed lectures.
Synthesize summaries, relationships between lectures, missing foundational knowledge to review, a sensible study order, assignments, and a simple concept knowledge map.
Return ONLY valid JSON:
{
  "lecture_summaries": [{"lecture_id": "string", "title": "string", "summary": "string"}],
  "key_topics": ["string"],
  "lecture_relationships": ["string"],
  "missing_foundations_to_review": ["string"],
  "recommended_learning_order": [{"step": 1, "lecture_id": "string", "title": "string", "reason": "string"}],
  "assignments_to_complete": [{"lecture_id": "string", "title": "string", "assignment": "string"}],
  "knowledge_map": [{"from_concept": "string", "to_concept": "string", "relationship": "string"}]
}
"""


class _QuizWrapper(BaseModel):
    questions: list[QuizQuestionSchema] = Field(min_length=1)


class _FlashcardWrapper(BaseModel):
    flashcards: list[FlashcardSchema] = Field(min_length=1)


class _EvaluateWrapper(BaseModel):
    is_correct: bool
    score: float = Field(ge=0.0, le=1.0)
    feedback: str = Field(min_length=3)
    revision_topics: list[str] = Field(default_factory=list)


class _CatchUpWrapper(BaseModel):
    lecture_summaries: list[dict[str, Any]]
    key_topics: list[str]
    lecture_relationships: list[str]
    missing_foundations_to_review: list[str]
    recommended_learning_order: list[dict[str, Any]]
    assignments_to_complete: list[dict[str, Any]]
    knowledge_map: list[ConceptNodeRelation] = Field(default_factory=list)


async def generate_quiz(
    registry: ProviderRegistry,
    request: GenerateQuizRequest,
    max_schema_retries: int = 2,
) -> GenerateQuizResponse:
    transcript = format_timestamped_transcript(request.segments)
    user_prompt = (
        f"COURSE: {request.course_code}\n"
        f"LECTURE: {request.lecture_title}\n"
        f"REQUESTED_QUESTION_COUNT: {request.count}\n"
        f"TIMESTAMPED_TRANSCRIPT:\n{transcript}"
    )
    parsed, provider, model, usages = await generate_validated_json(
        registry,
        _QuizWrapper,
        system_prompt=QUIZ_SYSTEM_PROMPT,
        user_prompt=user_prompt,
        operation_type="assessment.quiz",
        max_schema_retries=max_schema_retries,
    )
    return GenerateQuizResponse(
        lecture_id=request.lecture_id,
        questions=parsed.questions[: request.count],
        provider=provider,
        model=model,
        usage=usages[-1],
    )


async def generate_flashcards(
    registry: ProviderRegistry,
    request: GenerateFlashcardsRequest,
    max_schema_retries: int = 2,
) -> GenerateFlashcardsResponse:
    transcript = format_timestamped_transcript(request.segments)
    user_prompt = (
        f"LECTURE: {request.lecture_title}\n"
        f"REQUESTED_FLASHCARD_COUNT: {request.count}\n"
        f"TIMESTAMPED_TRANSCRIPT:\n{transcript}"
    )
    parsed, provider, model, usages = await generate_validated_json(
        registry,
        _FlashcardWrapper,
        system_prompt=FLASHCARDS_SYSTEM_PROMPT,
        user_prompt=user_prompt,
        operation_type="assessment.flashcards",
        max_schema_retries=max_schema_retries,
    )
    return GenerateFlashcardsResponse(
        lecture_id=request.lecture_id,
        flashcards=parsed.flashcards[: request.count],
        provider=provider,
        model=model,
        usage=usages[-1],
    )


async def evaluate_student_answer(
    registry: ProviderRegistry,
    request: EvaluateAnswerRequest,
    max_schema_retries: int = 2,
) -> EvaluateAnswerResponse:
    user_prompt = (
        f"QUESTION_TYPE: {request.question_type}\n"
        f"QUESTION: {request.question}\n"
        f"TOPIC: {request.topic or 'General Lecture Concept'}\n"
        f"EXPECTED_ANSWER: {request.correct_answer}\n"
        f"STUDENT_ANSWER: {request.student_answer}\n"
        f"LECTURE_CONTEXT: {request.lecture_context}"
    )
    parsed, provider, model, usages = await generate_validated_json(
        registry,
        _EvaluateWrapper,
        system_prompt=EVALUATE_SYSTEM_PROMPT,
        user_prompt=user_prompt,
        operation_type="assessment.evaluate",
        max_schema_retries=max_schema_retries,
    )
    return EvaluateAnswerResponse(
        is_correct=parsed.is_correct,
        score=parsed.score,
        feedback=parsed.feedback,
        revision_topics=parsed.revision_topics,
        provider=provider,
        model=model,
        usage=usages[-1],
    )


async def generate_catchup_report(
    registry: ProviderRegistry,
    request: CatchUpRequest,
    max_schema_retries: int = 2,
) -> CatchUpReportSchema:
    lectures_payload = [lec.model_dump() for lec in request.lectures]
    user_prompt = (
        f"COURSE_CODE: {request.course_code}\n"
        f"COURSE_TITLE: {request.course_title}\n"
        f"LECTURES_JSON: {json.dumps(lectures_payload)}"
    )
    parsed, provider, model, usages = await generate_validated_json(
        registry,
        _CatchUpWrapper,
        system_prompt=CATCHUP_SYSTEM_PROMPT,
        user_prompt=user_prompt,
        operation_type="course.catchup",
        max_schema_retries=max_schema_retries,
    )
    return CatchUpReportSchema(
        course_code=request.course_code,
        course_title=request.course_title,
        lecture_summaries=parsed.lecture_summaries,
        key_topics=parsed.key_topics,
        lecture_relationships=parsed.lecture_relationships,
        missing_foundations_to_review=parsed.missing_foundations_to_review,
        recommended_learning_order=parsed.recommended_learning_order,
        assignments_to_complete=parsed.assignments_to_complete,
        knowledge_map=parsed.knowledge_map,
        provider=provider,
        model=model,
        usage=usages[-1] if usages else None,
    )
