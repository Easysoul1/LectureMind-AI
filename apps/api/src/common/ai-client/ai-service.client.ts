import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { AppConfigService } from '../config/app-config.service';
import {
  AiAudioChunk,
  AiAudioPrepareResponse,
  AiCatchUpResponse,
  AiEmbedResponse,
  AiEvaluateAnswerResponse,
  AiFlashcardsResponse,
  AiLectureIntelligenceResponse,
  AiNoisySection,
  AiNormalizeResponse,
  AiQuizResponse,
  AiRagAskResponse,
  AiTranscribeResponse,
  AiTranscriptSegment,
} from './ai-service.types';

@Injectable()
export class AiServiceClient {
  constructor(private readonly config: AppConfigService) {}

  private async post<TResponse>(path: string, body: unknown): Promise<TResponse> {
    const url = `${this.config.env.AI_SERVICE_URL.replace(/\/$/, '')}${path}`;
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (this.config.env.AI_SERVICE_INTERNAL_TOKEN) {
      headers['x-internal-token'] = this.config.env.AI_SERVICE_INTERNAL_TOKEN;
    }

    const controller = new AbortController();
    const timeoutMs = (this.config.env.AI_PROVIDER_TIMEOUT_SECONDS + 30) * 1000;
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      const rawText = await response.text();
      if (!response.ok) {
        let errMessage = `AI service call to ${path} failed (${response.status})`;
        let errCode = 'AI_SERVICE_ERROR';
        try {
          const parsed = JSON.parse(rawText) as { message?: string; code?: string };
          if (parsed.message) errMessage = parsed.message;
          if (parsed.code) errCode = parsed.code;
        } catch {
          // Keep raw message fallback
        }
        throw new HttpException(
          { code: errCode, message: errMessage },
          response.status >= 400 && response.status < 600
            ? response.status
            : HttpStatus.BAD_GATEWAY,
        );
      }

      return JSON.parse(rawText) as TResponse;
    } catch (err) {
      if (err instanceof HttpException) {
        throw err;
      }
      if (err instanceof Error && err.name === 'AbortError') {
        throw new HttpException(
          { code: 'AI_SERVICE_TIMEOUT', message: `AI service timed out calling ${path}` },
          HttpStatus.GATEWAY_TIMEOUT,
        );
      }
      throw new HttpException(
        {
          code: 'AI_SERVICE_UNAVAILABLE',
          message: `Failed to reach AI service: ${err instanceof Error ? err.message : String(err)}`,
        },
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    } finally {
      clearTimeout(timer);
    }
  }

  async isHealthy(): Promise<{ healthy: boolean; details?: Record<string, unknown> }> {
    try {
      const url = `${this.config.env.AI_SERVICE_URL.replace(/\/$/, '')}/health`;
      const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
      if (!res.ok) return { healthy: false };
      const details = (await res.json()) as Record<string, unknown>;
      return { healthy: true, details };
    } catch {
      return { healthy: false };
    }
  }

  prepareAudio(params: {
    lecture_id: string;
    input_file_path: string;
    output_dir: string;
    chunk_duration_seconds?: number;
    chunk_overlap_seconds?: number;
  }): Promise<AiAudioPrepareResponse> {
    return this.post<AiAudioPrepareResponse>('/v1/audio/prepare', params);
  }

  transcribeChunks(params: {
    lecture_id: string;
    course_code: string;
    vocabulary: string[];
    chunks: AiAudioChunk[];
    noisy_sections: AiNoisySection[];
  }): Promise<AiTranscribeResponse> {
    return this.post<AiTranscribeResponse>('/v1/asr/transcribe', params);
  }

  normalizeTranscript(params: {
    lecture_id: string;
    course_code: string;
    course_title: string;
    vocabulary: string[];
    segments: AiTranscriptSegment[];
  }): Promise<AiNormalizeResponse> {
    return this.post<AiNormalizeResponse>('/v1/transcript/normalize', params);
  }

  generateLectureIntelligence(params: {
    lecture_id: string;
    course_code: string;
    course_title: string;
    lecture_title: string;
    segments: AiTranscriptSegment[];
  }): Promise<AiLectureIntelligenceResponse> {
    return this.post<AiLectureIntelligenceResponse>('/v1/lecture/intelligence', params);
  }

  generateEmbeddings(texts: string[]): Promise<AiEmbedResponse> {
    return this.post<AiEmbedResponse>('/v1/embeddings/generate', { texts });
  }

  askRag(params: {
    question: string;
    retrieved_chunks: Array<{
      lecture_id: string;
      lecture_title: string;
      course_id: string;
      segment_id?: string | null;
      source_type: string;
      content: string;
      start_seconds: number;
      end_seconds: number;
      topic?: string | null;
      similarity: number;
    }>;
    allow_general_knowledge_distinction?: boolean;
    min_similarity_threshold?: number;
  }): Promise<AiRagAskResponse> {
    return this.post<AiRagAskResponse>('/v1/rag/ask', params);
  }

  generateQuiz(params: {
    lecture_id: string;
    lecture_title: string;
    course_code: string;
    segments: AiTranscriptSegment[];
    count: number;
  }): Promise<AiQuizResponse> {
    return this.post<AiQuizResponse>('/v1/assessment/quiz', params);
  }

  generateFlashcards(params: {
    lecture_id: string;
    lecture_title: string;
    segments: AiTranscriptSegment[];
    count: number;
  }): Promise<AiFlashcardsResponse> {
    return this.post<AiFlashcardsResponse>('/v1/assessment/flashcards', params);
  }

  evaluateAnswer(params: {
    question: string;
    question_type: string;
    correct_answer: string;
    student_answer: string;
    topic?: string | null;
    lecture_context: string;
  }): Promise<AiEvaluateAnswerResponse> {
    return this.post<AiEvaluateAnswerResponse>('/v1/assessment/evaluate', params);
  }

  generateCatchUp(params: {
    course_id: string;
    course_code: string;
    course_title: string;
    lectures: Array<{
      lecture_id: string;
      title: string;
      created_at: string;
      summary_overview: string;
      topics: string[];
      assignments: string[];
    }>;
  }): Promise<AiCatchUpResponse> {
    return this.post<AiCatchUpResponse>('/v1/course/catch-up', params);
  }
}
