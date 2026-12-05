import { ConflictException } from '@nestjs/common';
import { JobStatus, LectureStatus } from '@prisma/client';
import { Queue } from 'bullmq';
import { AiServiceClient } from '../../common/ai-client/ai-service.client';
import { AppConfigService } from '../../common/config/app-config.service';
import { PrismaService } from '../../common/prisma/prisma.service';
import { StorageService } from '../../common/storage/storage.service';
import { TelemetryService } from '../telemetry/telemetry.service';
import { LectureProcessJobPayload } from './jobs.constants';
import { LecturePipelineRunner } from './lecture-pipeline.runner';
import { LectureQueueService } from './lecture-queue.service';

describe('LectureQueueService & LecturePipelineRunner (Unit)', () => {
  it('prevents duplicate concurrent jobs and reuses completed artifacts for identical media', async () => {
    const queue = { add: jest.fn() };
    const prisma = {
      lecture: { findUnique: jest.fn(), update: jest.fn() },
      lectureJob: { findFirst: jest.fn(), findUnique: jest.fn(), create: jest.fn(), update: jest.fn() },
      $transaction: jest.fn(),
    };
    prisma.$transaction.mockImplementation((cb: (tx: unknown) => unknown) => cb(prisma));
    const config = new AppConfigService();

    const queueService = new LectureQueueService(
      queue as unknown as Queue<LectureProcessJobPayload>,
      prisma as unknown as PrismaService,
      config,
    );

    prisma.lecture.findUnique.mockResolvedValue({
      id: 'lec-1',
      storageKey: 'lectures/lec-1/orig.mp3',
      contentHash: 'hash-123',
    });

    // Case 1: Already active job -> returns existing without calling queue.add
    prisma.lectureJob.findFirst.mockResolvedValueOnce({
      id: 'job-active',
      status: JobStatus.PROCESSING,
      progress: 40,
    });

    const dupRes = await queueService.enqueueLectureProcessing('lec-1');
    expect(dupRes.reused).toBe(true);
    expect(dupRes.job.id).toBe('job-active');
    expect(queue.add).not.toHaveBeenCalled();

    // Case 2: Already completed job with same idempotencyKey -> reuses completed results
    prisma.lectureJob.findFirst.mockResolvedValueOnce(null);
    prisma.lectureJob.findUnique.mockResolvedValueOnce({
      id: 'job-done',
      status: JobStatus.COMPLETED,
      progress: 100,
    });

    const completedRes = await queueService.enqueueLectureProcessing('lec-1');
    expect(completedRes.reused).toBe(true);
    expect(completedRes.job.id).toBe('job-done');
    expect(queue.add).not.toHaveBeenCalled();

    // Case 3: New job -> creates DB record + enqueues BullMQ job with unique jobId & backoff
    prisma.lectureJob.findFirst.mockResolvedValueOnce(null);
    prisma.lectureJob.findUnique.mockResolvedValueOnce(null);
    prisma.lectureJob.create.mockResolvedValueOnce({
      id: 'job-new',
      lectureId: 'lec-1',
      status: JobStatus.QUEUED,
      progress: 0,
    });

    const freshRes = await queueService.enqueueLectureProcessing('lec-1');
    expect(freshRes.reused).toBe(false);
    expect(queue.add).toHaveBeenCalledTimes(1);
    const [, payload, opts] = queue.add.mock.calls[0];
    expect(payload.lectureJobId).toBe('job-new');
    expect(opts.removeOnFail).toBe(false);
    expect(opts.backoff.type).toBe('exponential');
  });

  it('throws ConflictException when retrying a lecture with no failed job', async () => {
    const queue = { add: jest.fn() };
    const prisma = {
      lectureJob: { findFirst: jest.fn().mockResolvedValue(null) },
    };
    const queueService = new LectureQueueService(
      queue as unknown as Queue<LectureProcessJobPayload>,
      prisma as unknown as PrismaService,
      new AppConfigService(),
    );

    await expect(queueService.retryFailedLectureJob('lec-no-fail')).rejects.toThrow(
      ConflictException,
    );
  });

  it('preserves completed transcript checkpoints when a later AI step fails', async () => {
    const updatedJobSnapshots: Array<Record<string, unknown>> = [];
    const prisma = {
      lectureJob: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'job-1',
          lectureId: 'lec-1',
          status: JobStatus.QUEUED,
          completedStepsJson: [],
          checkpointDataJson: null,
          startedAt: null,
          lecture: {
            id: 'lec-1',
            courseId: 'course-1',
            title: 'CSC201 Week 1',
            storageKey: 'lectures/lec-1/audio.mp3',
            course: { code: 'CSC201', title: 'Data Structures', vocabularyJson: ['Recursion'] },
          },
        }),
        update: jest.fn().mockImplementation((args: { data: Record<string, unknown> }) => {
          updatedJobSnapshots.push(args.data);
          return Promise.resolve({});
        }),
      },
      lecture: {
        update: jest.fn().mockResolvedValue({}),
      },
      transcript: {
        count: jest.fn().mockResolvedValue(0),
        create: jest
          .fn()
          .mockResolvedValueOnce({ id: 'tr-orig' })
          .mockResolvedValueOnce({ id: 'tr-clean' }),
      },
      transcriptSegment: {
        createMany: jest.fn().mockResolvedValue({ count: 1 }),
        findMany: jest.fn().mockResolvedValue([
          {
            id: 'seg-1',
            segmentIndex: 0,
            chunkIndex: 0,
            startSeconds: 0,
            endSeconds: 10,
            text: 'Recursion na when function dey call itself.',
            speakerLabel: 'SPEAKER_0',
            confidence: 0.9,
            isUncertain: false,
            uncertaintyReason: null,
          },
        ]),
      },
      $transaction: jest.fn(),
    };
    prisma.$transaction.mockImplementation(async (arg: unknown) => {
      if (typeof arg === 'function') {
        return (arg as (tx: unknown) => Promise<unknown>)(prisma);
      }
      return Promise.all(arg as Array<Promise<unknown>>);
    });

    const aiClient = {
      prepareAudio: jest.fn().mockResolvedValue({
        lecture_id: 'lec-1',
        original_file_path: '/tmp/audio.mp3',
        processed_audio_path: '/tmp/proc.mp3',
        was_video: false,
        duration_seconds: 10,
        sample_rate: 16000,
        channels: 1,
        noisy_sections: [],
        chunks: [
          {
            chunk_index: 0,
            file_path: '/tmp/chunk_0.mp3',
            start_offset_seconds: 0,
            end_offset_seconds: 10,
            duration_seconds: 10,
            size_bytes: 5000,
          },
        ],
      }),
      transcribeChunks: jest.fn().mockResolvedValue({
        lecture_id: 'lec-1',
        full_text: 'Recursion na when function dey call itself.',
        segments: [
          {
            segment_index: 0,
            chunk_index: 0,
            start_seconds: 0,
            end_seconds: 10,
            text: 'Recursion na when function dey call itself.',
            is_uncertain: false,
          },
        ],
        provider: 'mock',
        model: 'mock-asr',
        processing_version: '1.0',
        usage_records: [],
      }),
      normalizeTranscript: jest.fn().mockResolvedValue({
        lecture_id: 'lec-1',
        original_full_text: 'Recursion na when function dey call itself.',
        clean_full_text: 'Recursion is when a function calls itself.',
        segments: [
          {
            segment_index: 0,
            start_seconds: 0,
            end_seconds: 10,
            original_text: 'Recursion na when function dey call itself.',
            clean_text: 'Recursion is when a function calls itself.',
            is_uncertain: false,
          },
        ],
        operations: [],
        uncertain_segment_indices: [],
        provider: 'mock',
        model: 'mock-llm',
        processing_version: '1.0',
        usage: {
          provider: 'mock',
          model: 'mock-llm',
          model_version: null,
          operation_type: 'transcript.normalize',
          input_tokens: 10,
          output_tokens: 12,
          audio_duration_seconds: null,
          processing_duration_ms: 4,
          status: 'SUCCESS',
          estimated_cost_usd: 0,
          was_fallback: false,
          failure_reason: null,
        },
      }),
      // Simulate external LLM quota exhaustion during Detailed Notes step!
      generateLectureIntelligence: jest.fn().mockRejectedValue(new Error('PROVIDER_QUOTA_EXHAUSTED')),
    };

    const storage = {
      resolveLocalPath: jest.fn().mockReturnValue('/tmp/audio.mp3'),
      getProcessingOutputDir: jest.fn().mockReturnValue('/tmp/out'),
    };
    const telemetry = {
      recordUsage: jest.fn().mockResolvedValue(undefined),
      recordFailure: jest.fn().mockResolvedValue(undefined),
    };

    const runner = new LecturePipelineRunner(
      prisma as unknown as PrismaService,
      aiClient as unknown as AiServiceClient,
      storage as unknown as StorageService,
      telemetry as unknown as TelemetryService,
      new AppConfigService(),
    );

    await expect(runner.execute('job-1')).rejects.toThrow('PROVIDER_QUOTA_EXHAUSTED');

    // Verify failure state preserved completed checkpoints so retry skips audio/ASR/normalization
    const finalUpdate = updatedJobSnapshots[updatedJobSnapshots.length - 1];
    expect(finalUpdate.status).toBe(JobStatus.FAILED);
    expect(finalUpdate.completedStepsJson).toEqual(['audio_prepared', 'transcribed', 'normalized']);
    expect(prisma.lecture.update).toHaveBeenLastCalledWith({
      where: { id: 'lec-1' },
      data: { status: LectureStatus.FAILED },
    });
    expect(telemetry.recordFailure).toHaveBeenCalledTimes(1);
  });
});
