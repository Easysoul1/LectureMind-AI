# Deployment & Zero-Cost Hosting Strategy

## 1. Separated Deployment Components

LectureMind AI cleanly separates its 7 runtime components so each can scale or deploy independently:

1. **Main API (`apps/api`)** — NestJS REST API & Swagger (`/api/docs`)
2. **Background Worker (`apps/api` BullMQ Worker)** — Runs embedded in `apps/api` for hackathon simplicity, or separated into a dedicated worker entrypoint in production
3. **AI & Audio Service (`apps/ai-service`)** — FastAPI + FFmpeg container (`apps/ai-service/Dockerfile`)
4. **PostgreSQL + pgvector** — Relational store + HNSW vector index
5. **Redis** — BullMQ job queue & retry store
6. **Frontend (`apps/web`)** — Next.js demonstration UI
7. **Object Storage** — MinIO / S3-compatible bucket (e.g., Cloudflare R2 / MinIO)

## 2. Realistic Free-Tier Hosting Options & Limitations

Free hosting tiers come with concrete operational constraints that must be planned for:

| Component | Zero-Cost Hosting Option | Documented Limitations |
| :--- | :--- | :--- |
| **PostgreSQL + pgvector** | **Neon** or **Supabase** (Free Tier) | Storage caps (~500 MB), connection limits, compute auto-suspend on inactivity. Supports `pgvector` natively. |
| **Redis** | **Upstash Redis** (Free Tier) | Daily command quotas; BullMQ polling consumes commands—set generous stall intervals or use local Docker Redis for demos. |
| **Frontend (`apps/web`)** | **Vercel** (Hobby Free Tier) | Free static/SSR hosting; point `NEXT_PUBLIC_API_URL` to deployed NestJS API. |
| **Main API & AI Service** | **Render** / **Railway** / **Hugging Face Spaces** | Free web instances spin down after inactivity, have ephemeral disks (do NOT rely on local disk persistence in cloud free tiers—use S3/R2!), and typically **do not guarantee always-on background workers**. |
| **Object Storage** | **Cloudflare R2** (10 GB free/month) or local **MinIO** | Requires S3 credentials (`STORAGE_DRIVER=minio` with R2 S3 endpoint). |

## 3. Recommended Hackathon Demonstration Deployment

Because free cloud tiers sleep containers and restrict long-running FFmpeg workers:
- **Primary Hackathon Demo**: Run locally via `docker compose up -d postgres redis minio minio-init` + local NestJS, FastAPI, and Next.js processes (guaranteed zero spin-down, full FFmpeg speed, local MinIO persistence, and instant Swagger/UI responsiveness).
- **Health Checks**:
  - Main API: `GET /api/health` (verifies PostgreSQL + AI service + configured providers)
  - AI Service: `GET /health` (verifies FFmpeg/ffprobe availability + active providers/embedding dimensions)

## 4. Production Path for University of Ibadan DLC

To move from hackathon MVP to institutional production:
1. Implement `UiDlcLmsProvider` satisfying `ILmsProvider` using UI DLC's Moodle/LTI 1.3 or institutional SSO API.
2. Deploy dedicated container replicas for API and BullMQ workers with S3/MinIO object storage and managed PostgreSQL + pgvector.
3. Replace free-tier AI APIs (which may retain/review prompts) with institutional/enterprise DPA-covered inference or self-hosted GPU Whisper + open-weight LLMs to guarantee student/lecturer data privacy.
