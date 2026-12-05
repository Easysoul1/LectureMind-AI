export interface AiUsageRecord {
  provider: string;
  model: string;
  model_version: string | null;
  operation_type: string;
  input_tokens: number | null;
  output_tokens: number | null;
  audio_duration_seconds: number | null;
  processing_duration_ms: number;
  status: 'SUCCESS' | 'FAILED';
  estimated_cost_usd: number | null;
  was_fallback: boolean;
  failure_reason: string | null;
}

export interface AiNoisySection {
  start_seconds: number;
  end_seconds: number;
  reason: string;
}

export interface AiAudioChunk {
  chunk_index: number;
  file_path: string;
  start_offset_seconds: number;
  end_offset_seconds: number;
  duration_seconds: number;
  size_bytes: number;
}

export interface AiAudioPrepareResponse {
  lecture_id: string;
  original_file_path: string;
  processed_audio_path: string;
  was_video: boolean;
  duration_seconds: number;
  sample_rate: number;
  channels: number;
  mean_volume_db: number | null;
  max_volume_db: number | null;
  noisy_sections: AiNoisySection[];
  chunks: AiAudioChunk[];
}

export interface AiTranscriptSegment {
  segment_index: number;
  chunk_index?: number | null;
  start_seconds: number;
  end_seconds: number;
  text: string;
  speaker_label?: string | null;
  confidence?: number | null;
  is_uncertain: boolean;
  uncertainty_reason?: string | null;
}

export interface AiTranscribeResponse {
  lecture_id: string;
  full_text: string;
  segments: AiTranscriptSegment[];
  provider: string;
  model: string;
  processing_version: string;
  usage_records: AiUsageRecord[];
}

export interface AiNormalizedSegment {
  segment_index: number;
  start_seconds: number;
  end_seconds: number;
  original_text: string;
  clean_text: string;
  speaker_label?: string | null;
  confidence?: number | null;
  is_uncertain: boolean;
  uncertainty_reason?: string | null;
}

export interface AiNormalizeResponse {
  lecture_id: string;
  original_full_text: string;
  clean_full_text: string;
  segments: AiNormalizedSegment[];
  operations: Array<{
    segment_index: number;
    original_excerpt: string;
    normalized_excerpt: string;
    operation_type: string;
    preserved_meaning: boolean;
  }>;
  uncertain_segment_indices: number[];
  provider: string;
  model: string;
  processing_version: string;
  usage: AiUsageRecord;
}

export interface AiLectureIntelligenceResponse {
  lecture_id: string;
  detailed_notes: Record<string, unknown>;
  concise_summary: Record<string, unknown>;
  extraction: {
    topics: Array<{
      order_index: number;
      title: string;
      description: string;
      start_seconds: number;
      end_seconds: number;
    }>;
    definitions: Array<{ term: string; definition: string; timestamp_seconds?: number | null }>;
    key_concepts: string[];
    examples: string[];
    learning_objectives: string[];
    announcements: Array<{
      content: string;
      verbatim_excerpt?: string | null;
      timestamp_seconds?: number | null;
    }>;
    assignments: Array<{
      title: string;
      instructions: string;
      due_date_stated?: string | null;
      timestamp_seconds?: number | null;
    }>;
    important_dates: string[];
    revision_topics: string[];
  };
  provider: string;
  model: string;
  processing_version: string;
  usage_records: AiUsageRecord[];
}

export interface AiEmbedResponse {
  embeddings: number[][];
  dimensions: number;
  provider: string;
  model: string;
  usage: AiUsageRecord;
}

export interface AiRagAskResponse {
  answer: string;
  general_explanation: string | null;
  sources: Array<{
    lecture_id: string;
    lecture_title?: string | null;
    segment_id?: string | null;
    timestamp: number;
    topic?: string | null;
    excerpt?: string | null;
  }>;
  grounded: boolean;
  insufficient_context: boolean;
  provider: string;
  model: string;
  usage: AiUsageRecord | null;
}

export interface AiQuizResponse {
  lecture_id: string;
  questions: Array<{
    question_type: 'MCQ' | 'TRUE_FALSE' | 'SHORT_ANSWER' | 'EXPLANATORY';
    question: string;
    options: string[];
    correct_answer: string;
    explanation: string;
    topic?: string | null;
    source_timestamp?: number | null;
  }>;
  provider: string;
  model: string;
  usage: AiUsageRecord;
}

export interface AiFlashcardsResponse {
  lecture_id: string;
  flashcards: Array<{
    front: string;
    back: string;
    topic?: string | null;
    source_timestamp?: number | null;
  }>;
  provider: string;
  model: string;
  usage: AiUsageRecord;
}

export interface AiEvaluateAnswerResponse {
  is_correct: boolean;
  score: number;
  feedback: string;
  revision_topics: string[];
  provider: string;
  model: string;
  usage: AiUsageRecord;
}

export interface AiCatchUpResponse {
  course_code: string;
  course_title: string;
  lecture_summaries: Array<Record<string, unknown>>;
  key_topics: string[];
  lecture_relationships: string[];
  missing_foundations_to_review: string[];
  recommended_learning_order: Array<Record<string, unknown>>;
  assignments_to_complete: Array<Record<string, unknown>>;
  knowledge_map: Array<{
    from_concept: string;
    to_concept: string;
    relationship: string;
  }>;
  provider: string;
  model: string;
  usage: AiUsageRecord | null;
}
