export const LECTURE_PROCESSING_QUEUE = 'lecture-processing';
export const LECTURE_PROCESS_JOB_NAME = 'lecture.process';

export type PipelineStep =
  | 'audio_prepared'
  | 'transcribed'
  | 'normalized'
  | 'intelligence_generated'
  | 'embedded'
  | 'revision_generated';

export interface LectureProcessJobPayload {
  lectureId: string;
  lectureJobId: string;
  forceReprocess?: boolean;
}

export interface JobCheckpointData {
  audio?: {
    processedAudioPath: string;
    durationSeconds: number;
    chunks: Array<{
      chunk_index: number;
      file_path: string;
      start_offset_seconds: number;
      end_offset_seconds: number;
      duration_seconds: number;
      size_bytes: number;
    }>;
    noisy_sections: Array<{
      start_seconds: number;
      end_seconds: number;
      reason: string;
    }>;
  };
  originalTranscriptId?: string;
  cleanTranscriptId?: string;
}
