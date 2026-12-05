# System Architecture — LectureMind AI

## 1. High-Level Architecture

LectureMind AI uses a clean two-service modular backend backed by PostgreSQL (`pgvector`), Redis (`BullMQ`), and S3-compatible object storage, with a minimal Next.js demonstration frontend.

```mermaid
flowchart TB
    subgraph Client
        Web["Next.js Demo UI (apps/web)"]
        LMS["Existing UI DLC LMS / Demo LMS Adapter"]
    end

    subgraph CoreBackend["Main Backend (apps/api — NestJS + TypeScript)"]
        Auth["Auth & Course RBAC Guards"]
        Ingestion["Lecture Ingestion & Upload"]
        Orchestrator["BullMQ Worker & Job State Machine"]
        RAG["RAG Controller & pgvector Search"]
        Assessment["Quiz, Flashcards & Catch-up"]
        Telemetry["Model Runs & Usage Telemetry"]
        Prisma["Prisma ORM"]
    end

    subgraph AIService["AI & Audio Service (apps/ai-service — Python FastAPI)"]
        Audio["FFmpeg Audio Extraction, Normalization & Chunking"]
        ASR["SpeechRecognitionProvider Interface"]
        NSI["Nigerian Speech Intelligence Layer"]
        Intel["Lecture Intelligence (Notes, Summary, Extraction)"]
        Embed["EmbeddingProvider Interface"]
        PromptRAG["Grounded RAG & Assessment Pipelines"]
    end

    subgraph Infra["Infrastructure (Docker Compose)"]
        PG[("PostgreSQL 16 + pgvector")]
        Redis[("Redis 7")]
        MinIO[("MinIO / Local Storage")]
    end

    Web --> Auth
    LMS <--> Auth
    Auth --> Ingestion
    Auth --> RAG
    Auth --> Assessment
    Ingestion --> MinIO
    Ingestion --> Redis
    Redis --> Orchestrator
    Orchestrator <--> AIService
    RAG <--> AIService
    Assessment <--> AIService
    CoreBackend --> Prisma
    Prisma --> PG
    Orchestrator --> Telemetry
    Telemetry --> Prisma
    AIService --> Audio
```

## 2. Why This Architecture?

1. **NestJS + TypeScript (`apps/api`)**: Handles HTTP REST APIs, OpenAPI/Swagger documentation, JWT authentication, strict course-level RBAC, Prisma database transactions, BullMQ job orchestration, and file storage. Keeps business rules and security boundaries strictly typed and testable.
2. **Python + FastAPI (`apps/ai-service`)**: Isolated to audio engineering (FFmpeg extraction, loudness normalization, noise stats, overlapped chunking), provider-agnostic AI adapters (ASR/LLM/Embeddings), Pydantic v2 structured output enforcement, and Nigerian speech WER benchmarking.
3. **PostgreSQL + pgvector**: Keeps relational course permissions and vector embeddings in a single ACID database. Authorization filters (`WHERE course_id IN (...)`) are enforced inside the SQL query *before* ranking nearest neighbors—preventing unauthorized lecture leakage structurally.
4. **Redis + BullMQ**: Decouples long-running 1–2 hour lecture processing from HTTP requests, enforces unique deterministic job IDs to prevent duplicate work, and checkpoints completed stages so retries never corrupt or redo valid artifacts.
5. **LMS Extension Boundary (`ILmsProvider`)**: Isolates all course, user, and enrollment lookups behind an interface so the Demo LMS adapter can later be swapped for UI DLC's production LMS API or LTI 1.3 integration without rewriting pipeline modules.

## 3. Security & Authorization Boundaries

- **Server-Side Secrets Only**: `GROQ_API_KEY`, `GEMINI_API_KEY`, and `JWT_SECRET` never reach the browser.
- **Never Trust Client User IDs**: The authenticated user ID and enrolled course list are resolved strictly from the verified JWT + `ILmsProvider`.
- **LLM Cannot Control Access**: The LLM receives *only* pre-authorized retrieved chunks; it has no database access or tool to switch courses.
- **Data Scope Isolation**:
  - *Course-shared artifacts*: Transcripts, detailed notes, summaries, topics, announcements, assignments, embeddings, and course-level quizzes/flashcards are generated once per lecture and reused by all authorized students.
  - *Private student data*: `ai_conversations`, `ai_messages`, and quiz evaluation attempts are strictly scoped to `userId`.

## 4. Provider Independence

All AI calls inside `apps/ai-service` flow through three abstract base classes:
- `SpeechRecognitionProvider`: `transcribe()`, `get_supported_formats()`, `get_model_information()`, `get_provider_limits()`
- `LanguageModelProvider`: `generate()`, `generate_structured()`, `get_model_information()`
- `EmbeddingProvider`: `generate_embeddings()`, `get_model_information()`

Every provider adapter standardizes authentication, request formatting, response parsing, timeouts, rate limits (`429`), quota exhaustion, retryable vs. non-retryable error classification, and nullable usage telemetry. Switching providers requires only changing `.env` variables.
