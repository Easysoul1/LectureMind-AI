# Complete Lecture Processing Pipeline

LectureMind AI executes a 16-step asynchronous pipeline orchestrated by BullMQ (`apps/api`) and executed by the Python AI & Audio Service (`apps/ai-service`).

```mermaid
flowchart TD
    S1["1. Lecture Ingestion & Validation"] --> S2["2. Audio Extraction (FFmpeg)"]
    S2 --> S3["3. Audio Preprocessing (16kHz mono, loudnorm, noise check)"]
    S3 --> S4["4. Overlapped Audio Chunking (e.g. 360s + 15s overlap)"]
    S4 --> S5["5. Chunk Transcription (ASR Provider + Course Vocabulary)"]
    S5 --> S6["6. Chronological Transcript Merging & Overlap Deduplication"]
    S6 --> S7["7. Nigerian Speech Intelligence (Clean Academic Transcript)"]
    S7 --> S8["8. Lecture Topic Segmentation"]
    S8 --> S9["9. Detailed Academic Notes Generation (JSON)"]
    S9 --> S10["10. Independent Concise Summary Generation (JSON)"]
    S10 --> S11["11. Academic Info Extraction (Definitions, Announcements, Assignments)"]
    S11 --> S12["12. Semantic Chunking & Embedding Generation"]
    S12 --> S13["13. pgvector Storage (Course + Lecture + Timestamp Metadata)"]
    S13 --> S14["14. RAG Question Answering Enabled"]
    S14 --> S15["15. Revision Resource Generation (Quizzes & Flashcards)"]
    S15 --> S16["16. Completion & Status Update"]
```

## Step-by-Step Guarantees

1. **Idempotency & Artifact Reuse**: Every processing job is assigned a deterministic `idempotencyKey = sha256(lectureId + fileContentHash + processingVersion + asrModel + llmModel)`. Duplicate requests while queued/processing return the active job instead of creating duplicate work.
2. **Checkpoint Persistence**: After each major milestone (`audio_prepared`, `transcribed`, `normalized`, `notes_generated`, `summary_generated`, `extracted`, `embedded`, `revision_generated`), completed artifacts are committed inside Prisma transactions and recorded in `lecture_jobs.completedSteps`.
3. **Safe Failure Recovery**: If an external AI provider hits a quota limit at Step 9 (Detailed Notes), the job transitions cleanly to `FAILED` with structured error metadata while preserving Steps 1–8 (processed audio, Original Transcript, Clean Academic Transcript, Topics). Calling `POST /api/lectures/:id/retry` resumes from Step 9 without re-transcribing audio or corrupting earlier artifacts.
4. **Original Transcript Immutability**: Step 6 writes `Transcript(type=ORIGINAL)`. Step 7 creates a separate `Transcript(type=CLEAN_ACADEMIC)` record. The original verbatim Nigerian English / Pidgin text is never overwritten.
5. **Structured Output Validation**: Steps 7–11 and 15 validate every LLM response against strict Pydantic v2 schemas. On malformed JSON or missing fields, the service retries up to `LLM_SCHEMA_RETRY_ATTEMPTS` with explicit validation feedback before failing cleanly—never saving corrupt JSON.
