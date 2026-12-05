import { Injectable } from '@nestjs/common';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  APP_NAME: z.string().default('LectureMind AI'),
  INSTITUTION_NAME: z.string().default('University of Ibadan Distance Learning Centre'),
  API_PORT: z.coerce.number().int().positive().default(4000),
  CORS_ORIGINS: z.string().default('http://localhost:3000'),
  JWT_SECRET: z.string().min(16).default('dev-lecturemind-jwt-secret-change-me'),
  JWT_EXPIRES_IN: z.string().default('24h'),
  AI_SERVICE_URL: z.string().url().default('http://localhost:8000'),
  AI_SERVICE_INTERNAL_TOKEN: z.string().default(''),
  LMS_PROVIDER: z.enum(['demo']).default('demo'),
  REDIS_HOST: z.string().default('localhost'),
  REDIS_PORT: z.coerce.number().int().positive().default(6379),
  REDIS_PASSWORD: z.string().default(''),
  STORAGE_DRIVER: z.enum(['local', 'minio']).default('local'),
  LOCAL_STORAGE_PATH: z.string().default('../../storage'),
  MINIO_ENDPOINT: z.string().default('localhost'),
  MINIO_PORT: z.coerce.number().int().positive().default(9000),
  MINIO_USE_SSL: z.string().default('false'),
  MINIO_ROOT_USER: z.string().default('minioadmin'),
  MINIO_ROOT_PASSWORD: z.string().default('minioadmin_dev_password'),
  MINIO_BUCKET: z.string().default('lecturemind-recordings'),
  MAX_UPLOAD_SIZE_MB: z.coerce.number().int().positive().default(250),
  MAX_LECTURE_DURATION_SECONDS: z.coerce.number().int().positive().default(9000),
  JOB_CONCURRENCY: z.coerce.number().int().positive().default(2),
  JOB_MAX_ATTEMPTS: z.coerce.number().int().positive().default(3),
  JOB_BACKOFF_MS: z.coerce.number().int().positive().default(5000),
  AUDIO_CHUNK_DURATION_SECONDS: z.coerce.number().int().positive().default(360),
  AUDIO_CHUNK_OVERLAP_SECONDS: z.coerce.number().int().min(0).default(15),
  EMBEDDING_DIMENSIONS: z.coerce.number().int().positive().default(768),
  AI_PROVIDER_TIMEOUT_SECONDS: z.coerce.number().int().positive().default(60),
  ASR_PROVIDER: z.string().default('mock'),
  ASR_MODEL: z.string().default('whisper-large-v3'),
  LLM_PROVIDER: z.string().default('mock'),
  LLM_MODEL: z.string().default('gemini-3.8-flash'),
  EMBEDDING_PROVIDER: z.string().default('mock'),
  EMBEDDING_MODEL: z.string().default('gemini-embedding-001'),
});

export type AppEnvConfig = z.infer<typeof envSchema>;

@Injectable()
export class AppConfigService {
  readonly env: AppEnvConfig;

  constructor() {
    this.env = envSchema.parse(process.env);
  }

  get maxUploadBytes(): number {
    return this.env.MAX_UPLOAD_SIZE_MB * 1024 * 1024;
  }

  get corsOrigins(): string[] {
    return this.env.CORS_ORIGINS.split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
}
