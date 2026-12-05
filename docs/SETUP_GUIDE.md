# Setup, Operations & Troubleshooting Guide

## 1. Local Infrastructure (Docker Compose)

Docker Compose manages PostgreSQL 16 (`pgvector/pgvector:pg16`), Redis 7, and MinIO with persistent volumes and health checks.

```bash
# Start infrastructure services
npm run infra:up

# Check container health
docker compose ps

# Follow logs
npm run infra:logs

# Stop infrastructure (preserves data volumes)
npm run infra:down

# Reset everything cleanly (destroys volumes and recreates)
npm run infra:reset
```

To run the entire stack (including containerized `api` and `ai-service`) inside Docker:
```bash
docker compose --profile full up --build
```

### Running Outside Docker
- Set `STORAGE_DRIVER=local` in `.env` so recordings are saved in `./storage` without requiring MinIO.
- Point `DATABASE_URL` and `REDIS_HOST` to any external or locally installed PostgreSQL (with `pgvector`) and Redis instance.

## 2. Database Migrations & Seeding

Never edit the production PostgreSQL schema manually. Always use Prisma migrations:

```bash
# Validate Prisma schema
npm run db:validate

# Generate typed Prisma client
npm run db:generate

# Development migration (applies migrations in apps/api/prisma/migrations/)
npm run db:migrate

# Production / CI non-interactive migration deploy
npm run db:migrate:deploy

# Seed University of Ibadan DLC demo courses and accounts
npm run db:seed
```

## 3. AI Provider Configuration

Configure providers exclusively via `.env`:

```env
# Live free-tier configuration
ASR_PROVIDER=groq
ASR_MODEL=whisper-large-v3
ASR_FALLBACK_PROVIDER=groq
ASR_FALLBACK_MODEL=whisper-large-v3-turbo

LLM_PROVIDER=gemini
LLM_MODEL=gemini-3.8-flash
LLM_FALLBACK_PROVIDER=groq
LLM_FALLBACK_MODEL=openai/gpt-oss-120b

EMBEDDING_PROVIDER=gemini
EMBEDDING_MODEL=gemini-embedding-001
EMBEDDING_DIMENSIONS=768

GROQ_API_KEY=your_groq_key
GEMINI_API_KEY=your_gemini_key
```

For completely offline local testing without API keys, set:
```env
ASR_PROVIDER=mock
LLM_PROVIDER=mock
EMBEDDING_PROVIDER=mock
```

## 4. Troubleshooting Common Failures

| Symptom | Cause | Fix |
| :--- | :--- | :--- |
| `Cannot connect to the Docker daemon` | Docker Desktop is not running | Launch Docker Desktop, wait for engine ready, then run `npm run infra:up`. |
| `Prisma P1012: Environment variable not found: DATABASE_URL` | Missing `.env` file | Copy `.env.example` to `.env` or export `DATABASE_URL`. |
| `extension "vector" is not available` | Standard Postgres image used instead of pgvector image | Ensure `docker-compose.yml` uses `pgvector/pgvector:pg16` (or install `pgvector` on your Postgres host). |
| `GROQ_API_KEY is not configured` / `401` | Live provider selected without API key | Set `GROQ_API_KEY` and `GEMINI_API_KEY` in `.env` and restart `ai-service`, or switch to `mock` mode for offline dev. |
| `PROVIDER_QUOTA_EXHAUSTED` / `429` mid-lecture | Free-tier daily/minute quota hit | Completed stages (transcripts, notes) remain safely preserved. Configure fallback provider (`LLM_FALLBACK_PROVIDER=groq`) and click **Retry Failed Job** (`POST /api/lectures/:id/retry`). |
| `FFMPEG_MISSING` | `ffmpeg` or `ffprobe` not in PATH | Install FFmpeg (`brew install ffmpeg` on macOS, `apt-get install ffmpeg` on Ubuntu/Debian). |
| `FILE_TOO_LARGE` (`413`) | Recording exceeds `MAX_UPLOAD_SIZE_MB` | Adjust `MAX_UPLOAD_SIZE_MB` in `.env` (default 250 MB) or compress video before upload. |
