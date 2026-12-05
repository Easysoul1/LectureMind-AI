# Database Design — LectureMind AI

Managed strictly via **Prisma ORM** (`apps/api/prisma/schema.prisma`) and **Prisma Migrations** (`apps/api/prisma/migrations/`). Production schemas must never be modified manually. Raw parameterized SQL (`$queryRaw` / `$executeRaw`) is used *only* for `pgvector` vector insertion and cosine similarity search (`<=>`), which Prisma does not natively type.

## 1. Entity-Relationship Diagram

```mermaid
erDiagram
    Course ||--o{ Lecture : has
    Course ||--o{ CourseEnrollment : has
    User ||--o{ CourseEnrollment : enrolled_in
    Lecture ||--o{ Transcript : produces
    Transcript ||--o{ TranscriptSegment : contains
    Lecture ||--o{ LectureNote : has
    Lecture ||--o{ LectureTopic : has
    Lecture ||--o{ LectureAnnouncement : has
    Lecture ||--o{ LectureAssignment : has
    Lecture ||--o{ LectureEmbedding : indexed_by
    TranscriptSegment ||--o{ LectureEmbedding : embeds
    Lecture ||--o{ LectureJob : processed_by
    Lecture ||--o{ QuizQuestion : generates
    Lecture ||--o{ Flashcard : generates
    User ||--o{ AiConversation : owns
    Course ||--o{ AiConversation : scoped_to
    AiConversation ||--o{ AiMessage : contains
    Lecture ||--o{ ModelRun : audited_by
    ModelRun ||--o{ ProviderUsage : records
```

## 2. Core Tables & Design Decisions

| Table | Purpose | Key Constraints & Indexes |
| :--- | :--- | :--- |
| `users` | Minimal LMS identity cache (demo LMS adapter; avoids duplicating full institutional student records) | `unique(email)`, `unique(externalLmsId)`, `role` enum (`STUDENT`, `LECTURER`, `ADMIN`) |
| `courses` | LMS course reference + `vocabularyJson` (course-specific academic terms for ASR prompting) | `unique(code)`, `unique(externalLmsId)` |
| `course_enrollments` | Authorizes which users can access which courses | `unique(userId, courseId)`, indexed on `userId` and `courseId` |
| `lectures` | Lecture metadata, storage keys (original media & processed audio), SHA-256 content hash, duration, status (`REGISTERED`, `UPLOADED`, `QUEUED`, `PROCESSING`, `COMPLETED`, `FAILED`) | `index(courseId, status)`, `index(contentHash)` |
| `transcripts` | Stores **Original** (`ORIGINAL`) and **Clean Academic** (`CLEAN_ACADEMIC`) transcripts separately; supports multiple versions for ASR comparison | `unique(lectureId, type, version)`, records `provider`, `model`, `processingVersion`, `status` |
| `transcript_segments` | Chronological timestamped segments (`startSeconds`, `endSeconds`), speaker label, provider confidence (nullable), `isUncertain` flag, normalization notes JSONB | `index(transcriptId, segmentIndex)`, `index(transcriptId, startSeconds)` |
| `lecture_notes` | Stores `DETAILED` notes and independent `SUMMARY` in JSONB with schema version, provider, model, status | `unique(lectureId, noteType, version)` |
| `lecture_topics` | Segmented academic topics with `startSeconds`, `endSeconds`, description, order | `index(lectureId, orderIndex)` |
| `lecture_announcements` | Extracted lecturer announcements with `sourceTimestamp` and optional verbatim quote | `index(lectureId)` |
| `lecture_assignments` | Extracted assignment instructions, explicit due date (never fabricated), `sourceTimestamp` | `index(lectureId)` |
| `lecture_embeddings` | `pgvector` column `embedding vector(768)` + `courseId`, `lectureId`, `segmentId`, `sourceType`, `content`, `startSeconds`, `endSeconds`, `provider`, `model` | HNSW cosine index (`vector_cosine_ops`) + btree `index(courseId, lectureId)` for fast pre-filtered retrieval |
| `lecture_jobs` | BullMQ job tracking: unique `idempotencyKey`, `bullmqJobId`, `currentStep`, `completedStepsJson`, `progress` (0–100), `status`, `attempts`, `errorCode`, `errorMessage`, `failedAt` | `unique(idempotencyKey)`, `index(lectureId, status)` |
| `quiz_questions` | MCQ, True/False, Short Answer, Explanatory questions with `sourceTimestamp` & `sourceSegmentId` | `index(lectureId, questionType)` |
| `flashcards` | Front/back revision cards with `sourceTimestamp` | `index(lectureId)` |
| `ai_conversations` & `ai_messages` | Private student chat history; `ai_messages` stores `grounded` boolean and `sourcesJson` citations | `index(userId, courseId)`, `index(conversationId, createdAt)` |
| `model_runs` & `provider_usage` | Operational audit & cost telemetry: provider, model, version, operationType, `inputTokens` (nullable), `outputTokens` (nullable), `audioDurationSeconds` (nullable), `processingDurationMs`, `status`, `estimatedCostUsd` (nullable), `failureReason` | `index(lectureId, operationType)`, `index(provider, createdAt)` |

## 3. Vector Dimension Synchronization

The embedding vector dimension is pinned to **`768`** (matching `EMBEDDING_DIMENSIONS=768` using Gemini Matryoshka `outputDimensionality: 768` and Mock 768-dim vectors). If the team switches to a model with a different dimension (e.g., 1536), a new Prisma migration must alter the `vector(N)` column and re-index embeddings rather than mixing incompatible dimensions.
