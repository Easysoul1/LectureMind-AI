# LectureMind AI

> **Configurable Branding:** Set `APP_NAME` and `INSTITUTION_NAME` in `.env` (defaults: `LectureMind AI` / `University of Ibadan Distance Learning Centre`).

An AI-powered academic learning companion designed to extend—not replace—the University of Ibadan Distance Learning Centre (UI DLC) LMS. It transforms 1–2 hour recorded virtual lectures into structured, searchable, timestamp-grounded learning resources with dedicated support for **Nigerian-accented English, Nigerian Pidgin, and English–Pidgin/Yoruba code-switching**.

## Architecture at a Glance

- **Main Backend (`apps/api`)**: NestJS + TypeScript + **Prisma ORM** + PostgreSQL 16 (`pgvector`) + Redis 7 (`BullMQ`) + Zod + OpenAPI/Swagger (`/api/docs`) + JWT Auth & Course RBAC + pluggable `ILmsProvider`.
- **AI & Audio Service (`apps/ai-service`)**: Python 3.12 + FastAPI + Pydantic v2 + **FFmpeg** audio extraction/normalization/overlapped chunking + provider-independent `SpeechRecognitionProvider`, `LanguageModelProvider`, and `EmbeddingProvider` interfaces (Groq Whisper, Google Gemini, Groq LLM fallback, and deterministic Mock test adapters).
- **Minimal Demo Frontend (`apps/web`)**: Next.js (App Router) demonstrating Dashboard, Lecture Upload, Step-by-step Processing Status & Retry, Lecture Details (9 tabs), Grounded RAG Assistant, and Course Catch-Up Mode.
- **Nigerian Speech Benchmark (`benchmarks/`)**: Real WER (`jiwer`) & academic terminology recall harness.

## Quick Start (Local Development)

### 1. Prerequisites
- Node.js 22+, npm 10+
- Python 3.11+ (3.12 recommended)
- FFmpeg (`ffmpeg` and `ffprobe` in `PATH`)
- Docker & Docker Compose (for PostgreSQL + pgvector, Redis, and MinIO)

### 2. Environment Setup
```bash
cp .env.example .env
# Edit .env and add your free-tier GROQ_API_KEY and GEMINI_API_KEY (or set ASR_PROVIDER=mock, LLM_PROVIDER=mock, EMBEDDING_PROVIDER=mock for offline testing).
```

### 3. Start Infrastructure (Docker Compose)
```bash
npm run infra:up        # Starts PostgreSQL (pgvector), Redis, MinIO & initializes bucket
npm run infra:logs      # Inspect infrastructure logs
npm run infra:down      # Stop infrastructure
npm run infra:reset     # Wipe volumes and recreate clean infrastructure
```

### 4. Install Dependencies, Migrate & Seed Database
```bash
npm install
npm run db:generate
npm run db:migrate      # Applies Prisma migrations including pgvector extension & HNSW index
npm run db:seed         # Seeds UI DLC demo courses (CSC201, GST101, MAT202) and demo accounts

# Python AI Service virtualenv
cd apps/ai-service
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
cd ../..
```

### 5. Run Services (3 terminals)
```bash
npm run dev:ai    # FastAPI AI & Audio Service -> http://localhost:8000/docs
npm run dev:api   # NestJS Main API & BullMQ Worker -> http://localhost:4000/api/docs
npm run dev:web   # Next.js Demo UI -> http://localhost:3000
```

### Demo Accounts (Seeded by `npm run db:seed`)
| Role | Email | Password | Authorized Courses |
| :--- | :--- | :--- | :--- |
| Lecturer | `lecturer@dlc.ui.edu.ng` | `DemoPass123!` | CSC201, GST101, MAT202 |
| Student 1 | `student.ade@dlc.ui.edu.ng` | `DemoPass123!` | CSC201, GST101 *(blocked from MAT202)* |
| Student 2 | `student.chidi@dlc.ui.edu.ng` | `DemoPass123!` | MAT202 only *(blocked from CSC201)* |

## Automated Testing & Quality Checks

All automated tests use deterministic mocked AI providers (zero paid API calls required):

```bash
# NestJS Unit Tests, Supertest API Integration Tests, Typecheck, Lint & Build
npm run typecheck
npm run lint
npm run test:api
npm run test:api:int
npm run build

# Python FastAPI & Real FFmpeg Audio Processing Tests
npm run test:ai
apps/ai-service/.venv/bin/ruff check apps/ai-service/app apps/ai-service/tests
```

## Documentation Index

1. [Project Overview](docs/PROJECT_OVERVIEW.md)
2. [System Architecture](docs/ARCHITECTURE.md)
3. [AI Provider Research & ADR](docs/AI_PROVIDER_RESEARCH.md)
4. [Nigerian Speech Benchmark Guide](docs/SPEECH_BENCHMARK.md)
5. [Database Design (Prisma + pgvector)](docs/DATABASE_DESIGN.md)
6. [API Documentation](docs/API_DOCUMENTATION.md)
7. [Complete 16-Step Processing Pipeline](docs/PROCESSING_PIPELINE.md)
8. [Detailed Setup & Troubleshooting Guide](docs/SETUP_GUIDE.md)
9. [Deployment & Zero-Cost Guide](docs/DEPLOYMENT.md)
10. [Hackathon Demonstration Playbook](docs/HACKATHON_DEMO.md)
# LectureMind-AI
