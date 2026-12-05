-- Enable pgvector extension for semantic lecture retrieval (768 dimensions)
CREATE EXTENSION IF NOT EXISTS vector;

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('STUDENT', 'LECTURER', 'ADMIN');
CREATE TYPE "LectureStatus" AS ENUM ('REGISTERED', 'UPLOADED', 'QUEUED', 'PROCESSING', 'COMPLETED', 'FAILED');
CREATE TYPE "TranscriptType" AS ENUM ('ORIGINAL', 'CLEAN_ACADEMIC');
CREATE TYPE "NoteType" AS ENUM ('DETAILED', 'SUMMARY');
CREATE TYPE "ResourceStatus" AS ENUM ('PENDING', 'COMPLETED', 'FAILED');
CREATE TYPE "JobStatus" AS ENUM ('QUEUED', 'PROCESSING', 'COMPLETED', 'FAILED');
CREATE TYPE "QuizQuestionType" AS ENUM ('MCQ', 'TRUE_FALSE', 'SHORT_ANSWER', 'EXPLANATORY');
CREATE TYPE "MessageRole" AS ENUM ('USER', 'ASSISTANT');
CREATE TYPE "EmbeddingSourceType" AS ENUM ('TRANSCRIPT_SEGMENT', 'DETAILED_NOTE', 'SUMMARY');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "external_lms_id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'STUDENT',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "courses" (
    "id" TEXT NOT NULL,
    "external_lms_id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "level" TEXT NOT NULL,
    "vocabulary_json" JSONB NOT NULL DEFAULT '[]',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "courses_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "course_enrollments" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "course_id" TEXT NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'STUDENT',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "course_enrollments_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "lectures" (
    "id" TEXT NOT NULL,
    "course_id" TEXT NOT NULL,
    "external_lms_lecture_id" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "lecturer_ref" TEXT,
    "original_file_name" TEXT,
    "mime_type" TEXT,
    "file_size_bytes" INTEGER,
    "content_hash" TEXT,
    "storage_key" TEXT,
    "processed_audio_path" TEXT,
    "duration_seconds" DOUBLE PRECISION,
    "status" "LectureStatus" NOT NULL DEFAULT 'REGISTERED',
    "is_demo_cached" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "lectures_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "transcripts" (
    "id" TEXT NOT NULL,
    "lecture_id" TEXT NOT NULL,
    "type" "TranscriptType" NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "full_text" TEXT NOT NULL,
    "language" TEXT DEFAULT 'en',
    "provider" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "processing_version" TEXT NOT NULL DEFAULT '1.0',
    "status" "ResourceStatus" NOT NULL DEFAULT 'COMPLETED',
    "metadata_json" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "transcripts_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "transcript_segments" (
    "id" TEXT NOT NULL,
    "transcript_id" TEXT NOT NULL,
    "segment_index" INTEGER NOT NULL,
    "chunk_index" INTEGER,
    "start_seconds" DOUBLE PRECISION NOT NULL,
    "end_seconds" DOUBLE PRECISION NOT NULL,
    "text" TEXT NOT NULL,
    "speaker_label" TEXT,
    "confidence" DOUBLE PRECISION,
    "is_uncertain" BOOLEAN NOT NULL DEFAULT false,
    "uncertainty_reason" TEXT,
    "normalization_notes" JSONB,
    CONSTRAINT "transcript_segments_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "lecture_notes" (
    "id" TEXT NOT NULL,
    "lecture_id" TEXT NOT NULL,
    "note_type" "NoteType" NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "content_json" JSONB NOT NULL,
    "provider" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "processing_version" TEXT NOT NULL DEFAULT '1.0',
    "status" "ResourceStatus" NOT NULL DEFAULT 'COMPLETED',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "lecture_notes_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "lecture_topics" (
    "id" TEXT NOT NULL,
    "lecture_id" TEXT NOT NULL,
    "order_index" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "start_seconds" DOUBLE PRECISION NOT NULL,
    "end_seconds" DOUBLE PRECISION NOT NULL,
    "provider" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "processing_version" TEXT NOT NULL DEFAULT '1.0',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "lecture_topics_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "lecture_announcements" (
    "id" TEXT NOT NULL,
    "lecture_id" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "verbatim_excerpt" TEXT,
    "source_timestamp" DOUBLE PRECISION,
    "provider" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "processing_version" TEXT NOT NULL DEFAULT '1.0',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "lecture_announcements_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "lecture_assignments" (
    "id" TEXT NOT NULL,
    "lecture_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "instructions" TEXT NOT NULL,
    "due_date_stated" TEXT,
    "source_timestamp" DOUBLE PRECISION,
    "provider" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "processing_version" TEXT NOT NULL DEFAULT '1.0',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "lecture_assignments_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "lecture_embeddings" (
    "id" TEXT NOT NULL,
    "lecture_id" TEXT NOT NULL,
    "course_id" TEXT NOT NULL,
    "segment_id" TEXT,
    "source_type" "EmbeddingSourceType" NOT NULL DEFAULT 'TRANSCRIPT_SEGMENT',
    "content" TEXT NOT NULL,
    "topic" TEXT,
    "start_seconds" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "end_seconds" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "embedding" vector(768),
    "provider" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "processing_version" TEXT NOT NULL DEFAULT '1.0',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "lecture_embeddings_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "lecture_jobs" (
    "id" TEXT NOT NULL,
    "lecture_id" TEXT NOT NULL,
    "idempotency_key" TEXT NOT NULL,
    "bullmq_job_id" TEXT,
    "job_type" TEXT NOT NULL DEFAULT 'lecture.process',
    "status" "JobStatus" NOT NULL DEFAULT 'QUEUED',
    "current_step" TEXT NOT NULL DEFAULT 'queued',
    "completed_steps_json" JSONB NOT NULL DEFAULT '[]',
    "progress" INTEGER NOT NULL DEFAULT 0,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "max_attempts" INTEGER NOT NULL DEFAULT 3,
    "error_code" TEXT,
    "error_message" TEXT,
    "checkpoint_data_json" JSONB,
    "started_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "failed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "lecture_jobs_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "quiz_questions" (
    "id" TEXT NOT NULL,
    "lecture_id" TEXT NOT NULL,
    "question_type" "QuizQuestionType" NOT NULL,
    "question" TEXT NOT NULL,
    "options_json" JSONB NOT NULL DEFAULT '[]',
    "correct_answer" TEXT NOT NULL,
    "explanation" TEXT NOT NULL,
    "topic" TEXT,
    "source_timestamp" DOUBLE PRECISION,
    "provider" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "processing_version" TEXT NOT NULL DEFAULT '1.0',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "quiz_questions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "flashcards" (
    "id" TEXT NOT NULL,
    "lecture_id" TEXT NOT NULL,
    "front" TEXT NOT NULL,
    "back" TEXT NOT NULL,
    "topic" TEXT,
    "source_timestamp" DOUBLE PRECISION,
    "provider" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "processing_version" TEXT NOT NULL DEFAULT '1.0',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "flashcards_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ai_conversations" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "course_id" TEXT NOT NULL,
    "lecture_id" TEXT,
    "title" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ai_conversations_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ai_messages" (
    "id" TEXT NOT NULL,
    "conversation_id" TEXT NOT NULL,
    "role" "MessageRole" NOT NULL,
    "content" TEXT NOT NULL,
    "general_explanation" TEXT,
    "grounded" BOOLEAN,
    "sources_json" JSONB,
    "provider" TEXT,
    "model" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ai_messages_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "model_runs" (
    "id" TEXT NOT NULL,
    "lecture_id" TEXT,
    "operation_type" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "model_version" TEXT,
    "processing_version" TEXT NOT NULL DEFAULT '1.0',
    "was_fallback" BOOLEAN NOT NULL DEFAULT false,
    "status" "ResourceStatus" NOT NULL DEFAULT 'COMPLETED',
    "failure_reason" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "model_runs_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "provider_usage" (
    "id" TEXT NOT NULL,
    "model_run_id" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "model_version" TEXT,
    "operation_type" TEXT NOT NULL,
    "input_tokens" INTEGER,
    "output_tokens" INTEGER,
    "audio_duration_seconds" DOUBLE PRECISION,
    "processing_duration_ms" INTEGER NOT NULL,
    "status" TEXT NOT NULL,
    "estimated_cost_usd" DOUBLE PRECISION,
    "failure_reason" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "provider_usage_pkey" PRIMARY KEY ("id")
);

-- Indexes & Unique Constraints
CREATE UNIQUE INDEX "users_external_lms_id_key" ON "users"("external_lms_id");
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");
CREATE UNIQUE INDEX "courses_external_lms_id_key" ON "courses"("external_lms_id");
CREATE UNIQUE INDEX "courses_code_key" ON "courses"("code");
CREATE UNIQUE INDEX "course_enrollments_user_id_course_id_key" ON "course_enrollments"("user_id", "course_id");
CREATE INDEX "course_enrollments_user_id_idx" ON "course_enrollments"("user_id");
CREATE INDEX "course_enrollments_course_id_idx" ON "course_enrollments"("course_id");
CREATE INDEX "lectures_course_id_status_idx" ON "lectures"("course_id", "status");
CREATE INDEX "lectures_content_hash_idx" ON "lectures"("content_hash");
CREATE UNIQUE INDEX "transcripts_lecture_id_type_version_key" ON "transcripts"("lecture_id", "type", "version");
CREATE INDEX "transcripts_lecture_id_type_idx" ON "transcripts"("lecture_id", "type");
CREATE INDEX "transcript_segments_transcript_id_segment_index_idx" ON "transcript_segments"("transcript_id", "segment_index");
CREATE INDEX "transcript_segments_transcript_id_start_seconds_idx" ON "transcript_segments"("transcript_id", "start_seconds");
CREATE UNIQUE INDEX "lecture_notes_lecture_id_note_type_version_key" ON "lecture_notes"("lecture_id", "note_type", "version");
CREATE INDEX "lecture_notes_lecture_id_note_type_idx" ON "lecture_notes"("lecture_id", "note_type");
CREATE INDEX "lecture_topics_lecture_id_order_index_idx" ON "lecture_topics"("lecture_id", "order_index");
CREATE INDEX "lecture_announcements_lecture_id_idx" ON "lecture_announcements"("lecture_id");
CREATE INDEX "lecture_assignments_lecture_id_idx" ON "lecture_assignments"("lecture_id");
CREATE INDEX "lecture_embeddings_course_id_lecture_id_idx" ON "lecture_embeddings"("course_id", "lecture_id");
CREATE INDEX "lecture_embeddings_lecture_id_source_type_idx" ON "lecture_embeddings"("lecture_id", "source_type");
CREATE INDEX "lecture_embeddings_vector_hnsw_idx" ON "lecture_embeddings" USING hnsw ("embedding" vector_cosine_ops);
CREATE UNIQUE INDEX "lecture_jobs_idempotency_key_key" ON "lecture_jobs"("idempotency_key");
CREATE INDEX "lecture_jobs_lecture_id_status_idx" ON "lecture_jobs"("lecture_id", "status");
CREATE INDEX "lecture_jobs_status_created_at_idx" ON "lecture_jobs"("status", "created_at");
CREATE INDEX "quiz_questions_lecture_id_question_type_idx" ON "quiz_questions"("lecture_id", "question_type");
CREATE INDEX "flashcards_lecture_id_idx" ON "flashcards"("lecture_id");
CREATE INDEX "ai_conversations_user_id_course_id_idx" ON "ai_conversations"("user_id", "course_id");
CREATE INDEX "ai_conversations_user_id_lecture_id_idx" ON "ai_conversations"("user_id", "lecture_id");
CREATE INDEX "ai_messages_conversation_id_created_at_idx" ON "ai_messages"("conversation_id", "created_at");
CREATE INDEX "model_runs_lecture_id_operation_type_idx" ON "model_runs"("lecture_id", "operation_type");
CREATE INDEX "model_runs_provider_created_at_idx" ON "model_runs"("provider", "created_at");
CREATE INDEX "provider_usage_provider_operation_type_idx" ON "provider_usage"("provider", "operation_type");
CREATE INDEX "provider_usage_created_at_idx" ON "provider_usage"("created_at");

-- Foreign Keys
ALTER TABLE "course_enrollments" ADD CONSTRAINT "course_enrollments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "course_enrollments" ADD CONSTRAINT "course_enrollments_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "courses"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "lectures" ADD CONSTRAINT "lectures_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "courses"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "transcripts" ADD CONSTRAINT "transcripts_lecture_id_fkey" FOREIGN KEY ("lecture_id") REFERENCES "lectures"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "transcript_segments" ADD CONSTRAINT "transcript_segments_transcript_id_fkey" FOREIGN KEY ("transcript_id") REFERENCES "transcripts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "lecture_notes" ADD CONSTRAINT "lecture_notes_lecture_id_fkey" FOREIGN KEY ("lecture_id") REFERENCES "lectures"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "lecture_topics" ADD CONSTRAINT "lecture_topics_lecture_id_fkey" FOREIGN KEY ("lecture_id") REFERENCES "lectures"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "lecture_announcements" ADD CONSTRAINT "lecture_announcements_lecture_id_fkey" FOREIGN KEY ("lecture_id") REFERENCES "lectures"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "lecture_assignments" ADD CONSTRAINT "lecture_assignments_lecture_id_fkey" FOREIGN KEY ("lecture_id") REFERENCES "lectures"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "lecture_embeddings" ADD CONSTRAINT "lecture_embeddings_lecture_id_fkey" FOREIGN KEY ("lecture_id") REFERENCES "lectures"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "lecture_embeddings" ADD CONSTRAINT "lecture_embeddings_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "courses"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "lecture_embeddings" ADD CONSTRAINT "lecture_embeddings_segment_id_fkey" FOREIGN KEY ("segment_id") REFERENCES "transcript_segments"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "lecture_jobs" ADD CONSTRAINT "lecture_jobs_lecture_id_fkey" FOREIGN KEY ("lecture_id") REFERENCES "lectures"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "quiz_questions" ADD CONSTRAINT "quiz_questions_lecture_id_fkey" FOREIGN KEY ("lecture_id") REFERENCES "lectures"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "flashcards" ADD CONSTRAINT "flashcards_lecture_id_fkey" FOREIGN KEY ("lecture_id") REFERENCES "lectures"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ai_conversations" ADD CONSTRAINT "ai_conversations_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ai_conversations" ADD CONSTRAINT "ai_conversations_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "courses"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ai_conversations" ADD CONSTRAINT "ai_conversations_lecture_id_fkey" FOREIGN KEY ("lecture_id") REFERENCES "lectures"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ai_messages" ADD CONSTRAINT "ai_messages_conversation_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "ai_conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "model_runs" ADD CONSTRAINT "model_runs_lecture_id_fkey" FOREIGN KEY ("lecture_id") REFERENCES "lectures"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "provider_usage" ADD CONSTRAINT "provider_usage_model_run_id_fkey" FOREIGN KEY ("model_run_id") REFERENCES "model_runs"("id") ON DELETE CASCADE ON UPDATE CASCADE;
