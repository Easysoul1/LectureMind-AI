# AI Provider Research & Architecture Decision Record (ADR)

**Verification Date:** December 2026  
**Budget Constraint:** Implementable at zero API credit purchase using genuinely available free developer tiers or locally downloadable open-weight models.

---

## 1. Provider Classification Rules

We strictly distinguish between:
- **Free Hosted API Inference**: Zero-cost developer tier with documented RPM/RPD/TPM limits (never assumed unlimited).
- **Downloadable Open-Weight / Self-Hosted**: Models downloadable from Hugging Face or runnable locally via GPU/CPU; requires local compute rather than free hosted cloud API calls.
- **Mock / Deterministic Test Provider**: Used solely for automated unit/integration tests and CI (`provider="mock"`), never misrepresented as live AI output.

---

## 2. Speech-to-Text (ASR) Providers Evaluated

| Provider / Model | Access Type | Verified Limits & Formats | Strengths for UI DLC | Limitations & Privacy |
| :--- | :--- | :--- | :--- | :--- |
| **Groq `whisper-large-v3`** | Free Hosted API (no card required) | Max direct upload: **25 MB** (100 MB developer tier); formats: `flac, mp3, m4a, mpeg, mpga, ogg, wav, webm`; **20 RPM**, **2,000 RPD**, **7,200 audio sec/hr** (2h/hr), **28,800 audio sec/day** (8h/day); min billed unit 10s. OpenAI-compatible `/openai/v1/audio/transcriptions`. | ~189x real-time speed; multilingual; supports `prompt` parameter for course vocabulary biasing; returns `verbose_json` segment timestamps & logprob/confidence metrics. | 25 MB upload cap requires FFmpeg chunking (5–8 min mono 16kHz MP3/OGG chunks stay ~3–6 MB). Free tier subject to provider retention/terms—requires lecture authorization before upload. |
| **Groq `whisper-large-v3-turbo`** | Free Hosted API (no card required) | Same free-tier limits as above (transcription endpoint only, no `/translations`). | ~216x real-time speed; strong fallback if `whisper-large-v3` faces congestion. | Transcription only; slightly lower multilingual accuracy on heavily accented/code-switched speech vs. full `large-v3` (verify via `benchmarks/run_benchmark.py`). |
| **Local `faster-whisper` (`openai/whisper-large-v3`)** | Downloadable Open-Weight (Self-Hosted) | Hardware-bound (CPU slow, GPU fast). | Complete data privacy; zero API quota limits. | Requires local GPU/RAM for fast hackathon demo turnaround; not a hosted free API. |
| **Nigerian Community Whisper Fine-Tunes** (`michaelodafe/whisper-pidgin-v1`, `LyngualLabs/whisper-small-yoruba`; corpus `kapturecx/ohun`) | Downloadable Open-Weight (Self-Hosted on Hugging Face) | Requires local PyTorch/Transformers/LoRA inference. | Specifically trained on Nigerian Pidgin (`pcm`) and Yorùbá (`yor`) speech corpora (e.g., Ohùn / WaZoBiaSpeech). | Not exposed as a guaranteed free hosted API; requires self-hosting or local benchmarking. |
| **NVIDIA Nemotron Transcribe / Google Cloud STT (`en-NG`)** | Promotional credits / Trial or Paid | Trial credits are temporary promotional allowances, not permanent free hosted APIs. | `en-NG` locale support on Google Cloud STT is relevant for production evaluation. | Excluded from default zero-cost stack to avoid depending on expiring trials; supported via pluggable `SpeechRecognitionProvider` interface. |

### ADR-01: Selected ASR Strategy
- **Primary**: `ASR_PROVIDER=groq`, `ASR_MODEL=whisper-large-v3` (with `whisper-large-v3-turbo` configurable as fast fallback).
- **Audio Chunking**: Mandatory FFmpeg conversion to mono 16 kHz compressed MP3/OGG in 360-second (6-minute) chunks with 15-second overlap so every request stays well under the 25 MB limit and preserves timestamps cleanly.
- **Official Reference**: [Groq Speech-to-Text Docs](https://console.groq.com/docs/speech-to-text) and [Groq Rate Limits](https://console.groq.com/docs/rate-limits).

---

## 3. Large Language Model (LLM) Providers Evaluated

| Provider / Model | Access Type | Verified Limits & Features | Strengths | Limitations & Privacy |
| :--- | :--- | :--- | :--- | :--- |
| **Google Gemini API** (`gemini-3.8-flash`, `gemini-4-hydrogen`, `gemini-3.5-flash-lite`) | Free Hosted API via Google AI Studio (no card required) | Per-project dynamic RPM/TPM/RPD quotas viewable in Google AI Studio (`aistudio.google.com`). Native JSON mode (`responseMimeType: "application/json"`). Note: `gemini-2.5-flash` is deprecated. | Large context windows ideal for multi-section university lectures; strong structured JSON adherence; unified REST API (`generativelanguage.googleapis.com/v1beta`). | **Data Privacy Notice**: Free-tier inputs/outputs may be used by Google to improve products and reviewed by humans. Must not send unapproved confidential recordings on free tier. |
| **Groq Hosted Open-Weight LLMs** (`openai/gpt-oss-120b`, `qwen/qwen3.8-27b`, `openai/gpt-oss-20b`) | Free Hosted API (no card required) | **30 RPM**, **1,000 RPD**, **8,000 TPM**, **200,000 TPD** per model (organization-wide). OpenAI-compatible `/openai/v1/chat/completions`. | Ultra-low latency; separate per-model quotas allow failover across models; great fallback when Gemini hits RPD/RPM caps. | **8,000 TPM bottleneck**: Long lecture transcripts must be chunked/windowed or summarized hierarchically when using Groq LLMs to avoid `413` / `429` errors. |
| **OpenRouter Free Variants** | Free Hosted API (`:free` variants) | Dynamic free-tier RPM/RPD caps; model availability rotates frequently. | Useful secondary OpenAI-compatible fallback. | Volatile model availability; keep optional via env config rather than hard-coded primary. |

### ADR-02: Selected LLM Strategy
- **Primary**: `LLM_PROVIDER=gemini`, `LLM_MODEL=gemini-3.8-flash` (easily overridden via env var to `gemini-4-hydrogen` or `gemini-3.5-flash-lite` depending on active AI Studio project quota).
- **Configurable Fallback**: `LLM_FALLBACK_PROVIDER=groq`, `LLM_FALLBACK_MODEL=openai/gpt-oss-120b` (or `qwen/qwen3.8-27b`).
- **Audit Rule**: Every generation records the *actual* `provider`, `model`, `wasFallback`, token counts (or `null` when omitted), latency, and status in `model_runs` / `provider_usage`.
- **Official References**: [Google AI Studio / Gemini API Docs](https://ai.google.dev/gemini-api/docs), [Groq Models Docs](https://console.groq.com/docs/models).

---

## 4. Embedding Providers Evaluated

| Provider / Model | Access Type | Output Dimensions & Limits | Notes |
| :--- | :--- | :--- | :--- |
| **Google Gemini `gemini-embedding-2`** | Free Hosted API (Google AI Studio) | Default **3072**, Matryoshka flexible truncation (`128`–`3072`; recommended `3072`, `1536`, or **`768`**); 8,192 input token limit. | High quality, free-tier eligible, supports `outputDimensionality: 768` for compact & fast pgvector HNSW indexing. |
| **Google Gemini `gemini-embedding-001`** | Free Hosted API (Legacy text-only) | Default **3072**, flexible truncation to **`768`**; 2,048 token limit; typical free baseline ~100 RPM / 1,000 RPD. | Drop-in fallback if `gemini-embedding-2` is unavailable in a region/project. |
| **Mock Deterministic Embedding (`mock`)** | Local deterministic (testing only) | Configurable (default **`768`**). | Used in Jest/Pytest CI and offline dev; tagged `provider="mock"`. |

### ADR-03: Selected Embedding Strategy
- **Primary**: `EMBEDDING_PROVIDER=gemini`, `EMBEDDING_MODEL=gemini-embedding-001` (or `gemini-embedding-2`), **`EMBEDDING_DIMENSIONS=768`** via explicit `outputDimensionality` request parameter so vector size is strictly synchronized with PostgreSQL `vector(768)` column and HNSW index.
- **Official Reference**: [Gemini Embeddings Documentation](https://ai.google.dev/gemini-api/docs/embeddings).

---

## 5. Infrastructure Decisions (ADR-04)

| Component | Decision | Rationale |
| :--- | :--- | :--- |
| **Main Backend** | NestJS + TypeScript + Prisma ORM | Modular DI, strong typing, BullMQ orchestration, Swagger/OpenAPI, type-safe DB migrations. |
| **AI & Audio Service** | Python 3.12 + FastAPI + Pydantic v2 + FFmpeg | Optimal tooling for FFmpeg audio pipelines, strict JSON schema validation, and `jiwer` WER benchmarking. |
| **Database & Vectors** | PostgreSQL 16 + `pgvector` | Unified relational + vector store avoids running a separate vector DB while allowing single-query SQL course-authorization joins/filters before vector similarity ranking. |
| **Queue** | Redis 7 + BullMQ | Reliable asynchronous multi-step job orchestration, idempotent job IDs, retries, and dead-letter inspection. |
| **Storage** | S3-compatible (`MinIO` in Docker) + local filesystem fallback | Reproducible S3 API locally while allowing operation without Docker if needed. |
| **Hosting (Zero-Cost Considerations)** | Local Docker Compose for reliable hackathon demo; optional free-tier split deployment (Vercel for Next.js, Neon/Supabase for PG+pgvector, Upstash for Redis, Render/HuggingFace Spaces for APIs — noting free-tier spin-down & worker limits in `docs/DEPLOYMENT.md`). | Avoids free-tier background worker termination risks during live judging. |

---

## 6. Integration Configuration Example

```env
# Speech-to-Text
ASR_PROVIDER=groq
ASR_MODEL=whisper-large-v3
ASR_FALLBACK_PROVIDER=groq
ASR_FALLBACK_MODEL=whisper-large-v3-turbo

# Large Language Model
LLM_PROVIDER=gemini
LLM_MODEL=gemini-3.8-flash
LLM_FALLBACK_PROVIDER=groq
LLM_FALLBACK_MODEL=openai/gpt-oss-120b

# Embeddings (dimension MUST match Prisma pgvector column)
EMBEDDING_PROVIDER=gemini
EMBEDDING_MODEL=gemini-embedding-001
EMBEDDING_DIMENSIONS=768
```
