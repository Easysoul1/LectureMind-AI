import json
from typing import Optional

from app.core.errors import StructuredOutputError
from app.providers.registry import ProviderRegistry
from app.schemas.contracts import (
    NormalizationOperation,
    NormalizedSegmentSchema,
    NormalizeTranscriptRequest,
    NormalizeTranscriptResponse,
)

NIGERIAN_SPEECH_SYSTEM_PROMPT = """You are the Nigerian Speech Intelligence Layer for a University of Ibadan Distance Learning academic platform.

Your task is to create a SEPARATE Clean Academic Transcript from a verbatim lecture transcript that may contain:
- Nigerian-accented formal English
- Informal Nigerian English
- Nigerian Pidgin (e.g., "Recursion na when function dey call itself", "The assignment wey I give una")
- English mixed with Pidgin or Yoruba expressions
- Academic and technical terminology

STRICT RULES:
1. NEVER invent technical definitions or alter the lecturer's conclusions, deadlines, or meaning.
2. Preserve all technical terms and course vocabulary accurately.
3. Improve punctuation, grammar, and academic readability while remaining faithful to what was spoken.
4. If a segment is flagged as uncertain or unclear, preserve the uncertain marker rather than fabricating missing words.
5. Return ONLY valid JSON matching:
{
  "segments": [
    {"segment_index": 0, "clean_text": "..."}
  ],
  "operations": [
    {
      "segment_index": 0,
      "original_excerpt": "...",
      "normalized_excerpt": "...",
      "operation_type": "pidgin_to_academic_english | punctuation_normalization | terminology_correction",
      "preserved_meaning": true
    }
  ]
}
"""


def build_asr_vocabulary_prompt(course_code: str, vocabulary: list[str]) -> Optional[str]:
    terms = [t.strip() for t in vocabulary if t and t.strip()]
    if not course_code and not terms:
        return None
    parts = ["University of Ibadan academic lecture."]
    if course_code:
        parts.append(f"Course: {course_code}.")
    if terms:
        parts.append(f"Key academic vocabulary: {', '.join(terms)}.")
    return " ".join(parts)


async def normalize_transcript(
    registry: ProviderRegistry,
    request: NormalizeTranscriptRequest,
) -> NormalizeTranscriptResponse:
    """
    Generate a separate Clean Academic Transcript while keeping the original
    verbatim transcript 100% immutable.
    """
    original_full_text = " ".join(s.text.strip() for s in request.segments if s.text.strip())
    segments_payload = [
        {
            "segment_index": seg.segment_index,
            "start_seconds": seg.start_seconds,
            "end_seconds": seg.end_seconds,
            "text": seg.text,
            "is_uncertain": seg.is_uncertain,
            "confidence": seg.confidence,
        }
        for seg in request.segments
    ]

    user_prompt = (
        f"COURSE_CODE: {request.course_code}\n"
        f"COURSE_TITLE: {request.course_title}\n"
        f"COURSE_VOCABULARY: {json.dumps(request.vocabulary)}\n"
        f"SEGMENTS_JSON: {json.dumps(segments_payload)}"
    )

    result = await registry.generate_structured(
        system_prompt=NIGERIAN_SPEECH_SYSTEM_PROMPT,
        user_prompt=user_prompt,
        operation_type="transcript.normalize",
        temperature=0.1,
    )
    parsed = result.parsed_json
    if not isinstance(parsed, dict) or not isinstance(parsed.get("segments"), list):
        raise StructuredOutputError(
            "Normalization model returned invalid JSON structure.",
            provider=result.provider,
            model=result.model,
        )

    clean_by_idx = {
        int(item["segment_index"]): str(item.get("clean_text", "")).strip()
        for item in parsed["segments"]
        if isinstance(item, dict) and "segment_index" in item
    }

    normalized_segments: list[NormalizedSegmentSchema] = []
    uncertain_indices: list[int] = []
    for seg in request.segments:
        clean_text = clean_by_idx.get(seg.segment_index) or seg.text
        if seg.is_uncertain:
            uncertain_indices.append(seg.segment_index)
        normalized_segments.append(
            NormalizedSegmentSchema(
                segment_index=seg.segment_index,
                start_seconds=seg.start_seconds,
                end_seconds=seg.end_seconds,
                original_text=seg.text,  # Original verbatim text preserved untouched
                clean_text=clean_text,
                speaker_label=seg.speaker_label,
                confidence=seg.confidence,
                is_uncertain=seg.is_uncertain,
                uncertainty_reason=seg.uncertainty_reason,
            )
        )

    operations: list[NormalizationOperation] = []
    for raw_op in parsed.get("operations") or []:
        if isinstance(raw_op, dict):
            try:
                operations.append(NormalizationOperation.model_validate(raw_op))
            except Exception:
                continue

    clean_full_text = " ".join(s.clean_text for s in normalized_segments if s.clean_text)
    assert result.usage is not None
    return NormalizeTranscriptResponse(
        lecture_id=request.lecture_id,
        original_full_text=original_full_text,
        clean_full_text=clean_full_text,
        segments=normalized_segments,
        operations=operations,
        uncertain_segment_indices=uncertain_indices,
        provider=result.provider,
        model=result.model,
        usage=result.usage,
    )
