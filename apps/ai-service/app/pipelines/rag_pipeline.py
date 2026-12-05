import json
from typing import Optional

from pydantic import BaseModel, Field

from app.pipelines.lecture_intelligence import generate_validated_json
from app.providers.registry import ProviderRegistry
from app.schemas.contracts import RagAskRequest, RagAskResponse, SourceCitation

RAG_SYSTEM_PROMPT = """You are a grounded academic AI assistant for University of Ibadan Distance Learning students.
Answer the student's question STRICTLY using the authorized retrieved lecture chunks provided in CONTEXT_JSON.

MANDATORY GROUNDING RULES:
1. NEVER invent or fabricate what the lecturer said.
2. If the provided CONTEXT_JSON does not contain sufficient relevant information to answer the question, set "grounded": false, "insufficient_context": true, "cited_chunk_indices": [], and clearly state that the authorized lecture materials do not contain this information.
3. Only cite chunk indices that actually appear in CONTEXT_JSON (0-indexed).
4. If helpful and allowed, put general academic background in "general_explanation" so it is clearly separated from what the lecturer specifically taught in "answer".
5. Return ONLY valid JSON:
{
  "answer": "string",
  "general_explanation": "string or null",
  "grounded": true,
  "insufficient_context": false,
  "cited_chunk_indices": [0]
}
"""


class _RawRagOutput(BaseModel):
    answer: str = Field(min_length=5)
    general_explanation: Optional[str] = None
    grounded: bool
    insufficient_context: bool = False
    cited_chunk_indices: list[int] = Field(default_factory=list)


async def answer_rag_question(
    registry: ProviderRegistry,
    request: RagAskRequest,
    max_schema_retries: int = 2,
) -> RagAskResponse:
    """
    Hallucination-resistant RAG synthesizer:
    - Short-circuits when no retrieved chunks pass similarity threshold.
    - Strips any fabricated/out-of-range chunk citations.
    - Forces grounded=False if no valid source citation remains.
    """
    eligible = [
        ch
        for ch in request.retrieved_chunks
        if ch.similarity >= request.min_similarity_threshold and ch.content.strip()
    ]

    model_info = registry.llm_primary.get_model_information()
    if not eligible:
        return RagAskResponse(
            answer="The authorized lecture materials do not contain sufficient information to answer this question.",
            general_explanation=None,
            sources=[],
            grounded=False,
            insufficient_context=True,
            provider=model_info.provider,
            model=model_info.model,
            usage=None,
        )

    context_payload = [
        {
            "chunk_index": idx,
            "lecture_id": ch.lecture_id,
            "lecture_title": ch.lecture_title,
            "timestamp_seconds": ch.start_seconds,
            "topic": ch.topic,
            "similarity": round(ch.similarity, 4),
            "content": ch.content,
        }
        for idx, ch in enumerate(eligible)
    ]

    user_prompt = (
        f"STUDENT_QUESTION: {request.question}\n"
        f"ALLOW_GENERAL_KNOWLEDGE_DISTINCTION: {request.allow_general_knowledge_distinction}\n"
        f"CONTEXT_JSON: {json.dumps(context_payload)}"
    )

    parsed, provider, model, usages = await generate_validated_json(
        registry,
        _RawRagOutput,
        system_prompt=RAG_SYSTEM_PROMPT,
        user_prompt=user_prompt,
        operation_type="rag.answer",
        max_schema_retries=max_schema_retries,
    )

    valid_citations: list[SourceCitation] = []
    seen_keys: set[tuple[str, float]] = set()
    for idx in parsed.cited_chunk_indices:
        if 0 <= idx < len(eligible):
            ch = eligible[idx]
            key = (ch.lecture_id, ch.start_seconds)
            if key not in seen_keys:
                seen_keys.add(key)
                valid_citations.append(
                    SourceCitation(
                        lecture_id=ch.lecture_id,
                        lecture_title=ch.lecture_title or None,
                        segment_id=ch.segment_id,
                        timestamp=ch.start_seconds,
                        topic=ch.topic,
                        excerpt=ch.content[:240],
                    )
                )

    # Hallucination guard: never claim grounded=True without at least one verified source citation
    grounded = bool(parsed.grounded and not parsed.insufficient_context and len(valid_citations) > 0)
    insufficient = bool(parsed.insufficient_context or not grounded)
    answer_text = parsed.answer
    if insufficient and not parsed.insufficient_context:
        answer_text = "The authorized lecture materials do not provide verifiable evidence to answer this question."

    return RagAskResponse(
        answer=answer_text,
        general_explanation=(
            parsed.general_explanation if request.allow_general_knowledge_distinction else None
        ),
        sources=valid_citations if grounded else [],
        grounded=grounded,
        insufficient_context=insufficient,
        provider=provider,
        model=model,
        usage=usages[-1] if usages else None,
    )
