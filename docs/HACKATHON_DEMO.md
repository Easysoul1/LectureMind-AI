# Hackathon Demonstration Playbook — University of Ibadan DLC Scenario

## Core Pitch Message

> *"We are not simply recording lectures or summarizing meetings. We are transforming academic lectures into searchable, reusable and personalized learning resources for University of Ibadan Distance Learning students."*

---

## Pre-Demo Checklist (10 Minutes Before Judging)

1. Confirm Docker Desktop is running and infrastructure is healthy: `npm run infra:up && docker compose ps`.
2. Confirm migrations and seed data are loaded: `npm run db:migrate:deploy && npm run db:seed`.
3. Start all 3 services (`npm run dev:ai`, `npm run dev:api`, `npm run dev:web`) and verify `GET http://localhost:4000/api/health` returns `status: "ok"`.
4. Have a **permissioned 2–5 minute Nigerian academic lecture recording** (MP3 or MP4) ready to upload live.
5. Prepare a **backup pre-processed lecture** (marked `isDemoCached: true` if pre-run earlier) in case venue Wi-Fi drops or free-tier AI quotas throttle during judging. Always transparently label any pre-processed backup lecture.

---

## Step-by-Step Live Demonstration Script (5–7 Minutes)

1. **The Problem & LMS Extension Architecture (45s)**
   - Show the **Sign In** screen (`http://localhost:3000`) and Swagger API docs (`http://localhost:4000/api/docs`).
   - Emphasize: We extend UI DLC's existing LMS via `ILmsProvider`; we do not rebuild course enrollment.
2. **Upload & Asynchronous Pipeline (60s)**
   - Sign in as Lecturer (`lecturer@dlc.ui.edu.ng` / `DemoPass123!`).
   - Go to **Upload & Process Lecture**, select **CSC201 — Data Structures and Algorithms**, enter title, upload the permissioned audio/video recording, and click **Upload & Start Processing**.
   - Show the **Processing Status** checklist progressing live across all 6 checkpointed stages (FFmpeg extraction/chunking → Groq Whisper transcription → Nigerian Speech Normalization → Detailed Notes & Summary → pgvector Embeddings → Quizzes & Flashcards).
3. **Nigerian Speech Intelligence Differentiator (60s)**
   - Open **Tab 2: Original Transcript** — show verbatim Nigerian English / Pidgin expressions preserved with timestamps and confidence/uncertainty flags.
   - Open **Tab 3: Clean Transcript** — show the separately generated clean academic version that clarifies grammar/punctuation without erasing the lecturer's original words or meaning.
4. **Structured Academic Intelligence (45s)**
   - Switch across **Tab 4: Detailed Notes** (comprehensive 12-section academic notes), **Tab 5: Summary** (independent short revision summary), **Tab 6: Topics** (timestamped segments), and **Tab 7: Announcements** (extracted deadlines & Assignment instructions).
5. **Grounded RAG & Strict Course Authorization (60s)**
   - Open **Tab 8: Ask AI** and ask: *"What did the lecturer say about recursion?"*
   - Point out the **`Grounded in Lecture`** badge and verifiable **timestamp citations** (`[MM:SS]`).
   - Ask an off-topic question (e.g., *"What did the lecturer say about Roman history?"*) to show **`Insufficient Lecture Context`** refusal — zero hallucination!
   - Sign out and sign in as **Student Chidi (`student.chidi@dlc.ui.edu.ng`, enrolled ONLY in MAT202)** to prove CSC201 lectures are completely hidden and blocked (`403 COURSE_ACCESS_DENIED`) before RAG retrieval ever runs.
6. **Revision & Catch-Up Mode (45s)**
   - Sign in as **Student Ade (`student.ade@dlc.ui.edu.ng`, enrolled in CSC201)**, open **Tab 9: Practice Questions** to check an answer and view **Flashcards**, then open **Catch-Up & Cross-Lecture Search** to generate a CSC201 **Course Catch-Up Report** with recommended learning order and concept knowledge map.
