import hashlib
import json
import math
import re
from typing import Any, Optional

from app.providers.base import (
    EmbeddingProvider,
    EmbeddingResult,
    LanguageModelProvider,
    LlmResult,
    ModelInfo,
    ProviderLimits,
    SpeechRecognitionProvider,
    TranscriptionResult,
)
from app.schemas.contracts import TranscriptSegmentSchema, UsageRecord


class MockAsrProvider(SpeechRecognitionProvider):
    """
    Deterministic mock ASR adapter for automated CI tests and offline development.
    Always labels outputs with provider='mock' — never presented as live transcription.
    """

    def __init__(self, model: str = "mock-asr-v1"):
        self.model = model

    def get_supported_formats(self) -> list[str]:
        return ["mp3", "wav", "m4a", "ogg", "flac", "webm"]

    def get_model_information(self) -> ModelInfo:
        return ModelInfo(
            provider="mock",
            model=self.model,
            version="1.0-test",
            access_type="mock_test_adapter",
        )

    def get_provider_limits(self) -> ProviderLimits:
        return ProviderLimits(max_file_size_bytes=25 * 1024 * 1024)

    async def transcribe(
        self,
        audio_file_path: str,
        *,
        prompt: Optional[str] = None,
        language: Optional[str] = None,
        chunk_index: int = 0,
        chunk_duration_seconds: Optional[float] = None,
    ) -> TranscriptionResult:
        dur = float(chunk_duration_seconds or 30.0)
        part = round(dur / 3.0, 2)
        if chunk_index == 0:
            raw_segments = [
                (0.0, part, "Good morning class, today we go look into Data Structures and Recursion.", 0.91),
                (part, round(part * 2, 2), "Recursion na when function dey call itself until e reach base case.", 0.87),
                (
                    round(part * 2, 2),
                    dur,
                    "Make sure you understand this particular concept because the assignment wey I give una is due Friday.",
                    0.84,
                ),
            ]
        else:
            raw_segments = [
                (
                    0.0,
                    part,
                    "Make sure you understand this particular concept because the assignment wey I give una is due Friday.",
                    0.85,
                ),
                (part, round(part * 2, 2), "Next we examine Binary Tree traversal and stack overflow prevention.", 0.90),
                (round(part * 2, 2), dur, "Please revise Algorithms and submit Assignment 2 on the UI DLC portal.", 0.88),
            ]

        segments = [
            TranscriptSegmentSchema(
                segment_index=i,
                chunk_index=chunk_index,
                start_seconds=s,
                end_seconds=e,
                text=t,
                speaker_label="SPEAKER_0",
                confidence=c,
                is_uncertain=c < 0.6,
            )
            for i, (s, e, t, c) in enumerate(raw_segments)
        ]
        full_text = " ".join(seg.text for seg in segments)
        usage = UsageRecord(
            provider="mock",
            model=self.model,
            model_version="1.0-test",
            operation_type="asr.transcribe",
            input_tokens=None,
            output_tokens=None,
            audio_duration_seconds=dur,
            processing_duration_ms=5,
            status="SUCCESS",
            estimated_cost_usd=0.0,
            was_fallback=False,
        )
        return TranscriptionResult(
            text=full_text,
            segments=segments,
            provider="mock",
            model=self.model,
            usage=usage,
            language=language or "en",
        )


class MockLlmProvider(LanguageModelProvider):
    """
    Deterministic mock LLM adapter for unit/integration tests and offline CI.
    Explicitly tagged provider='mock'. Produces schema-valid structured outputs
    grounded strictly in the supplied input prompt.
    """

    PIDGIN_RULES = [
        (r"\bna when function dey call itself\b", "is a programming technique in which a function calls itself"),
        (r"\buntil e reach base case\b", "until it reaches a base case"),
        (r"\btoday we go look into\b", "today we will examine"),
        (r"\bwey I give una\b", "that I assigned to you"),
        (r"\buna\b", "you all"),
        (r"\bdey\b", "is"),
    ]

    def __init__(self, model: str = "mock-llm-v1"):
        self.model = model

    def get_model_information(self) -> ModelInfo:
        return ModelInfo(
            provider="mock",
            model=self.model,
            version="1.0-test",
            access_type="mock_test_adapter",
        )

    def _normalize_nigerian_sentence(self, text: str) -> str:
        clean = text.strip()
        for pattern, replacement in self.PIDGIN_RULES:
            clean = re.sub(pattern, replacement, clean, flags=re.IGNORECASE)
        if clean and clean[-1] not in ".?!":
            clean += "."
        return clean[0].upper() + clean[1:] if clean else clean

    async def generate(
        self,
        system_prompt: str,
        user_prompt: str,
        *,
        operation_type: str = "llm.generate",
        temperature: float = 0.2,
    ) -> LlmResult:
        text = f"[MOCK RESPONSE] Processed request for {operation_type}."
        usage = UsageRecord(
            provider="mock",
            model=self.model,
            model_version="1.0-test",
            operation_type=operation_type,
            input_tokens=len(user_prompt.split()),
            output_tokens=len(text.split()),
            audio_duration_seconds=None,
            processing_duration_ms=4,
            status="SUCCESS",
            estimated_cost_usd=0.0,
        )
        return LlmResult(text=text, parsed_json=None, provider="mock", model=self.model, usage=usage)

    async def generate_structured(
        self,
        system_prompt: str,
        user_prompt: str,
        *,
        operation_type: str = "llm.generate_structured",
        temperature: float = 0.1,
        schema_hint: Optional[dict[str, Any]] = None,
    ) -> LlmResult:
        payload = self._dispatch_structured(operation_type, user_prompt)
        raw_text = json.dumps(payload)
        usage = UsageRecord(
            provider="mock",
            model=self.model,
            model_version="1.0-test",
            operation_type=operation_type,
            input_tokens=len(user_prompt.split()),
            output_tokens=len(raw_text.split()),
            audio_duration_seconds=None,
            processing_duration_ms=5,
            status="SUCCESS",
            estimated_cost_usd=0.0,
        )
        return LlmResult(
            text=raw_text,
            parsed_json=payload,
            provider="mock",
            model=self.model,
            usage=usage,
        )

    def _dispatch_structured(self, operation_type: str, user_prompt: str) -> dict[str, Any]:
        if operation_type == "transcript.normalize":
            match = re.search(r"SEGMENTS_JSON:\s*(\[.*\])", user_prompt, flags=re.DOTALL)
            segments_raw = json.loads(match.group(1)) if match else []
            out_segments = []
            operations = []
            for seg in segments_raw:
                orig = seg.get("text", "")
                clean = self._normalize_nigerian_sentence(orig)
                idx = int(seg.get("segment_index", 0))
                out_segments.append({"segment_index": idx, "clean_text": clean})
                if clean != orig:
                    operations.append(
                        {
                            "segment_index": idx,
                            "original_excerpt": orig,
                            "normalized_excerpt": clean,
                            "operation_type": "nigerian_academic_normalization",
                            "preserved_meaning": True,
                        }
                    )
            return {"segments": out_segments, "operations": operations}

        if operation_type == "lecture.detailed_notes":
            return {
                "lecture_overview": "This lecture introduces core data structures and recursion, explaining base cases, call stack behavior, binary tree traversal, and upcoming coursework obligations.",
                "learning_objectives": [
                    "Define recursion and explain the mandatory role of a base case.",
                    "Recognize how recursive calls relate to stack overflow prevention.",
                    "Identify binary tree traversal fundamentals and course assignment requirements.",
                ],
                "major_topics": [
                    {
                        "title": "Introduction to Data Structures and Recursion",
                        "subtopics": ["Recursive Function Calls", "Base Case Termination"],
                        "explanation": "The lecturer explains that recursion occurs when a function invokes itself repeatedly until a terminating base case is reached, preventing infinite recursion.",
                        "examples": ["A recursive function terminating when it reaches its base case."],
                        "timestamp_seconds": 10.0,
                    },
                    {
                        "title": "Binary Tree Traversal and Stack Safety",
                        "subtopics": ["Tree Traversal", "Stack Overflow Prevention"],
                        "explanation": "Building on recursion, the lecture connects recursive execution to binary tree traversal and warns students to prevent stack overflow errors.",
                        "examples": ["Traversing binary tree nodes recursively with bounded depth."],
                        "timestamp_seconds": 35.0,
                    },
                ],
                "definitions": [
                    {
                        "term": "Recursion",
                        "definition": "A programming technique in which a function calls itself until it reaches a base case.",
                        "timestamp_seconds": 10.0,
                    }
                ],
                "lecturer_examples": [
                    "Explaining recursion via a self-calling function terminating at its base case."
                ],
                "important_observations": [
                    "Omitting a base case in recursive functions leads to stack overflow."
                ],
                "concept_relationships": [
                    "Functions -> Recursion -> Base Case -> Binary Tree Traversal"
                ],
                "important_announcements": [
                    "Students must review algorithms and submit Assignment 2 on the UI DLC portal."
                ],
                "assignment_instructions": [
                    "Complete the assigned recursion exercise and submit Assignment 2 via the UI DLC portal by Friday."
                ],
                "conclusion": "Students should master recursive base cases and binary tree traversal before submitting Assignment 2 on Friday.",
            }

        if operation_type == "lecture.concise_summary":
            return {
                "lecture_overview": "Concise revision summary covering recursion, base cases, and binary tree traversal.",
                "main_concepts": ["Recursion", "Base Case", "Binary Tree Traversal", "Stack Overflow Prevention"],
                "important_definitions": [
                    {
                        "term": "Recursion",
                        "definition": "A function calling itself until reaching a base case.",
                        "timestamp_seconds": 10.0,
                    }
                ],
                "key_takeaways": [
                    "Every recursive function requires a base case to terminate safely.",
                    "Recursion directly supports binary tree traversal.",
                ],
                "important_instructions": ["Submit Assignment 2 on the UI DLC portal by Friday."],
                "topics_to_revise": ["Recursion and Base Cases", "Binary Tree Traversal", "Algorithms"],
            }

        if operation_type == "lecture.academic_extraction":
            return {
                "topics": [
                    {
                        "order_index": 0,
                        "title": "Introduction to Data Structures and Recursion",
                        "description": "Core definition of recursion and base case termination.",
                        "start_seconds": 0.0,
                        "end_seconds": 30.0,
                    },
                    {
                        "order_index": 1,
                        "title": "Binary Tree Traversal and Assignment Briefing",
                        "description": "Tree traversal, stack overflow prevention, and Assignment 2 deadline.",
                        "start_seconds": 30.0,
                        "end_seconds": 60.0,
                    },
                ],
                "definitions": [
                    {
                        "term": "Recursion",
                        "definition": "A programming technique in which a function calls itself until it reaches a base case.",
                        "timestamp_seconds": 10.0,
                    }
                ],
                "key_concepts": ["Data Structures", "Recursion", "Base Case", "Binary Tree", "Stack Overflow"],
                "examples": ["Function calling itself until reaching the base case."],
                "learning_objectives": ["Understand recursion and base cases", "Apply recursion to binary trees"],
                "announcements": [
                    {
                        "content": "Assignment 2 must be submitted on the UI DLC portal by Friday.",
                        "verbatim_excerpt": "the assignment wey I give una is due Friday",
                        "timestamp_seconds": 20.0,
                    }
                ],
                "assignments": [
                    {
                        "title": "Assignment 2",
                        "instructions": "Complete and submit Assignment 2 on the UI DLC portal.",
                        "due_date_stated": "Friday",
                        "timestamp_seconds": 20.0,
                    }
                ],
                "important_dates": ["Friday — Assignment 2 submission deadline"],
                "revision_topics": ["Recursion", "Base Case", "Binary Tree Traversal"],
            }

        if operation_type == "rag.answer":
            context_match = re.search(r"CONTEXT_JSON:\s*(\[.*\])", user_prompt, flags=re.DOTALL)
            question_match = re.search(r"STUDENT_QUESTION:\s*(.+)", user_prompt)
            chunks = json.loads(context_match.group(1)) if context_match else []
            question = (question_match.group(1).strip() if question_match else "").lower()

            if not chunks:
                return {
                    "answer": "The authorized lecture materials do not contain sufficient information to answer this question.",
                    "general_explanation": None,
                    "grounded": False,
                    "insufficient_context": True,
                    "cited_chunk_indices": [],
                }

            # Check lexical relevance so unrelated questions trigger insufficient_context
            stop_words = {"what", "did", "the", "lecturer", "say", "about", "explain", "is", "are", "how", "in", "this", "lecture", "a", "an", "of", "to", "for"}
            q_terms = [w for w in re.findall(r"[a-z0-9]+", question) if len(w) > 2 and w not in stop_words]
            matched_indices = []
            for idx, ch in enumerate(chunks):
                content_lower = (ch.get("content") or "").lower()
                if any(term in content_lower for term in q_terms) or float(ch.get("similarity", 0)) >= 0.55:
                    matched_indices.append(idx)

            if not matched_indices:
                return {
                    "answer": "The authorized lecture recordings do not mention this topic. I cannot state what the lecturer said about it.",
                    "general_explanation": None,
                    "grounded": False,
                    "insufficient_context": True,
                    "cited_chunk_indices": [],
                }

            top = chunks[matched_indices[0]]
            return {
                "answer": f"According to the lecture recording: {top['content']}",
                "general_explanation": "In general computer science, clarifying the foundational definition alongside the lecturer's example strengthens exam readiness.",
                "grounded": True,
                "insufficient_context": False,
                "cited_chunk_indices": matched_indices[:2],
            }

        if operation_type == "assessment.quiz":
            return {
                "questions": [
                    {
                        "question_type": "MCQ",
                        "question": "According to the lecture, what prevents a recursive function from running infinitely?",
                        "options": ["A base case", "A global variable", "A database index", "A loop counter only"],
                        "correct_answer": "A base case",
                        "explanation": "The lecturer stated that recursion continues until the function reaches its base case.",
                        "topic": "Recursion",
                        "source_timestamp": 10.0,
                    },
                    {
                        "question_type": "TRUE_FALSE",
                        "question": "True or False: Recursion is when a function calls itself.",
                        "options": ["True", "False"],
                        "correct_answer": "True",
                        "explanation": "The lecturer explicitly defined recursion as a function calling itself.",
                        "topic": "Recursion",
                        "source_timestamp": 10.0,
                    },
                    {
                        "question_type": "SHORT_ANSWER",
                        "question": "When did the lecturer say Assignment 2 is due?",
                        "options": [],
                        "correct_answer": "Friday",
                        "explanation": "The lecturer announced that the assignment is due on Friday on the UI DLC portal.",
                        "topic": "Course Announcements",
                        "source_timestamp": 20.0,
                    },
                    {
                        "question_type": "EXPLANATORY",
                        "question": "Explain how recursion relates to binary tree traversal and stack overflow prevention.",
                        "options": [],
                        "correct_answer": "Binary tree traversal uses recursive calls, which must reach a base case to prevent stack overflow.",
                        "explanation": "Both concepts were linked directly in the second section of the lecture.",
                        "topic": "Binary Tree Traversal",
                        "source_timestamp": 35.0,
                    },
                ]
            }

        if operation_type == "assessment.flashcards":
            return {
                "flashcards": [
                    {
                        "front": "What is Recursion?",
                        "back": "A programming technique in which a function calls itself until it reaches a base case.",
                        "topic": "Recursion",
                        "source_timestamp": 10.0,
                    },
                    {
                        "front": "Why is a base case mandatory in recursion?",
                        "back": "It stops repeated self-calls and prevents stack overflow.",
                        "topic": "Recursion",
                        "source_timestamp": 10.0,
                    },
                    {
                        "front": "Which tree structure was linked to recursive traversal in this lecture?",
                        "back": "Binary Tree traversal.",
                        "topic": "Binary Tree Traversal",
                        "source_timestamp": 35.0,
                    },
                ]
            }

        if operation_type == "assessment.evaluate":
            expected_m = re.search(r"EXPECTED_ANSWER:\s*(.+)", user_prompt)
            student_m = re.search(r"STUDENT_ANSWER:\s*(.+)", user_prompt)
            topic_m = re.search(r"TOPIC:\s*(.+)", user_prompt)
            expected = (expected_m.group(1).strip().lower() if expected_m else "")
            student = (student_m.group(1).strip().lower() if student_m else "")
            topic = (topic_m.group(1).strip() if topic_m else "Lecture Fundamentals")

            expected_tokens = set(re.findall(r"[a-z0-9]+", expected))
            student_tokens = set(re.findall(r"[a-z0-9]+", student))
            overlap = len(expected_tokens & student_tokens) / max(1, len(expected_tokens))
            is_correct = overlap >= 0.5 or (expected and expected in student)
            return {
                "is_correct": bool(is_correct),
                "score": round(1.0 if is_correct else min(0.45, overlap), 2),
                "feedback": (
                    "Correct! Your answer aligns with what the lecturer taught."
                    if is_correct
                    else f"Not quite complete. Review the expected concept: {expected}."
                ),
                "revision_topics": [] if is_correct else [topic],
            }

        if operation_type == "course.catchup":
            lectures_match = re.search(r"LECTURES_JSON:\s*(\[.*\])", user_prompt, flags=re.DOTALL)
            lectures = json.loads(lectures_match.group(1)) if lectures_match else []
            key_topics: list[str] = []
            assignments: list[dict[str, Any]] = []
            summaries: list[dict[str, Any]] = []
            order: list[dict[str, Any]] = []
            for idx, lec in enumerate(lectures):
                summaries.append(
                    {
                        "lecture_id": lec["lecture_id"],
                        "title": lec["title"],
                        "summary": lec.get("summary_overview", ""),
                    }
                )
                order.append(
                    {
                        "step": idx + 1,
                        "lecture_id": lec["lecture_id"],
                        "title": lec["title"],
                        "reason": "Foundational topic sequence" if idx == 0 else "Builds upon earlier lecture concepts",
                    }
                )
                for topic in lec.get("topics", []):
                    if topic not in key_topics:
                        key_topics.append(topic)
                for a in lec.get("assignments", []):
                    assignments.append({"lecture_id": lec["lecture_id"], "title": lec["title"], "assignment": a})

            knowledge_map = []
            for i in range(len(key_topics) - 1):
                knowledge_map.append(
                    {
                        "from_concept": key_topics[i],
                        "to_concept": key_topics[i + 1],
                        "relationship": "leads_to",
                    }
                )
            return {
                "lecture_summaries": summaries,
                "key_topics": key_topics or ["Core Course Concepts"],
                "lecture_relationships": [
                    f"Lecture progression links {', '.join(key_topics[:4]) or 'core modules'}."
                ],
                "missing_foundations_to_review": key_topics[:2] or ["Introductory definitions"],
                "recommended_learning_order": order,
                "assignments_to_complete": assignments,
                "knowledge_map": knowledge_map,
            }

        return {}


class MockEmbeddingProvider(EmbeddingProvider):
    """
    Deterministic bag-of-ngrams hashing embedding provider for CI and offline development.
    Produces L2-normalized vectors of exact configured dimension so cosine similarity
    meaningfully ranks lexically related academic texts without external API calls.
    """

    def __init__(self, dimensions: int = 768, model: str = "mock-embedding-v1"):
        self.dimensions = dimensions
        self.model = model

    def get_model_information(self) -> ModelInfo:
        return ModelInfo(
            provider="mock",
            model=self.model,
            version="1.0-test",
            access_type="mock_test_adapter",
            dimensions=self.dimensions,
        )

    def _embed_single(self, text: str) -> list[float]:
        vec = [0.0] * self.dimensions
        tokens = re.findall(r"[a-z0-9]+", text.lower())
        if not tokens:
            vec[0] = 1.0
            return vec

        features = list(tokens) + [f"{tokens[i]}_{tokens[i+1]}" for i in range(len(tokens) - 1)]
        for feat in features:
            digest = hashlib.sha256(feat.encode("utf-8")).digest()
            idx = int.from_bytes(digest[:4], "big") % self.dimensions
            sign = 1.0 if (digest[4] & 1) == 0 else -1.0
            vec[idx] += sign

        norm = math.sqrt(sum(v * v for v in vec)) or 1.0
        return [round(v / norm, 6) for v in vec]

    async def generate_embeddings(
        self,
        texts: list[str],
        *,
        operation_type: str = "embedding.generate",
    ) -> EmbeddingResult:
        vectors = [self._embed_single(t) for t in texts]
        usage = UsageRecord(
            provider="mock",
            model=self.model,
            model_version="1.0-test",
            operation_type=operation_type,
            input_tokens=sum(len(t.split()) for t in texts),
            output_tokens=None,
            audio_duration_seconds=None,
            processing_duration_ms=2,
            status="SUCCESS",
            estimated_cost_usd=0.0,
        )
        return EmbeddingResult(
            vectors=vectors,
            dimensions=self.dimensions,
            provider="mock",
            model=self.model,
            usage=usage,
        )
