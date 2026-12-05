import { InjectQueue } from '@nestjs/bullmq';
import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { JobStatus, LectureStatus } from '@prisma/client';
import { Queue } from 'bullmq';
import * as crypto from 'crypto';
import { AppConfigService } from '../../common/config/app-config.service';
import { PrismaService } from '../../common/prisma/prisma.service';
import {
  LECTURE_PROCESS_JOB_NAME,
  LECTURE_PROCESSING_QUEUE,
  LectureProcessJobPayload,
} from './jobs.constants';

@Injectable()
export class LectureQueueService {
  constructor(
    @InjectQueue(LECTURE_PROCESSING_QUEUE)
    private readonly lectureQueue: Queue<LectureProcessJobPayload>,
    private readonly prisma: PrismaService,
    private readonly config: AppConfigService,
  ) {}

  buildIdempotencyKey(lectureId: string, contentHash: string, versionTag = 'v1'): string {
    const raw = [
      lectureId,
      contentHash,
      this.config.env.ASR_PROVIDER,
      this.config.env.ASR_MODEL,
      this.config.env.LLM_PROVIDER,
      this.config.env.LLM_MODEL,
      versionTag,
    ].join(':');
    return crypto.createHash('sha256').update(raw).digest('hex');
  }

  async enqueueLectureProcessing(lectureId: string, forceReprocess = false) {
    const lecture = await this.prisma.lecture.findUnique({ where: { id: lectureId } });
    if (!lecture) {
      throw new NotFoundException({ code: 'LECTURE_NOT_FOUND', message: 'Lecture not found.' });
    }
    if (!lecture.storageKey || !lecture.contentHash) {
      throw new BadRequestException({
        code: 'NO_RECORDING_UPLOADED',
        message: 'Upload an audio or video recording before starting processing.',
      });
    }

    // Prevent concurrent duplicate processing for the same lecture
    const activeJob = await this.prisma.lectureJob.findFirst({
      where: {
        lectureId,
        status: { in: [JobStatus.QUEUED, JobStatus.PROCESSING] },
      },
      orderBy: { createdAt: 'desc' },
    });
    if (activeJob) {
      return {
        job: activeJob,
        reused: true,
        message: 'Lecture is already queued or currently processing.',
      };
    }

    const versionTag = forceReprocess ? `force-${Date.now()}` : 'v1';
    const idempotencyKey = this.buildIdempotencyKey(lectureId, lecture.contentHash, versionTag);

    const existingSameConfig = await this.prisma.lectureJob.findUnique({
      where: { idempotencyKey },
    });

    if (existingSameConfig && existingSameConfig.status === JobStatus.COMPLETED && !forceReprocess) {
      return {
        job: existingSameConfig,
        reused: true,
        message: 'Reusing existing completed processing results for unchanged lecture media.',
      };
    }

    if (existingSameConfig && existingSameConfig.status === JobStatus.FAILED && !forceReprocess) {
      return this.retryFailedLectureJob(lectureId);
    }

    const bullmqJobId = `lecture-${lectureId}-${idempotencyKey.slice(0, 12)}`;

    const jobRecord = await this.prisma.$transaction(async (tx) => {
      const created = await tx.lectureJob.create({
        data: {
          lectureId,
          idempotencyKey,
          bullmqJobId,
          status: JobStatus.QUEUED,
          currentStep: 'queued',
          progress: 0,
          maxAttempts: this.config.env.JOB_MAX_ATTEMPTS,
        },
      });

      await tx.lecture.update({
        where: { id: lectureId },
        data: { status: LectureStatus.QUEUED },
      });
      return created;
    });

    await this.lectureQueue.add(
      LECTURE_PROCESS_JOB_NAME,
      { lectureId, lectureJobId: jobRecord.id, forceReprocess },
      {
        jobId: bullmqJobId,
        attempts: this.config.env.JOB_MAX_ATTEMPTS,
        backoff: {
          type: 'exponential',
          delay: this.config.env.JOB_BACKOFF_MS,
        },
        removeOnComplete: 50,
        removeOnFail: false, // Keep failed jobs reviewable
      },
    );

    return {
      job: jobRecord,
      reused: false,
      message: 'Lecture processing job queued.',
    };
  }

  async retryFailedLectureJob(lectureId: string) {
    const failedJob = await this.prisma.lectureJob.findFirst({
      where: { lectureId, status: JobStatus.FAILED },
      orderBy: { updatedAt: 'desc' },
    });

    if (!failedJob) {
      throw new ConflictException({
        code: 'NO_FAILED_JOB_TO_RETRY',
        message: 'There is no failed processing job to retry for this lecture.',
      });
    }

    const retryBullmqId = `lecture-retry-${lectureId}-${Date.now()}`;
    const updatedJob = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.lectureJob.update({
        where: { id: failedJob.id },
        data: {
          status: JobStatus.QUEUED,
          bullmqJobId: retryBullmqId,
          errorCode: null,
          errorMessage: null,
          failedAt: null,
          currentStep: 'queued_retry',
        },
      });
      await tx.lecture.update({
        where: { id: lectureId },
        data: { status: LectureStatus.QUEUED },
      });
      return updated;
    });

    await this.lectureQueue.add(
      LECTURE_PROCESS_JOB_NAME,
      { lectureId, lectureJobId: updatedJob.id },
      {
        jobId: retryBullmqId,
        attempts: this.config.env.JOB_MAX_ATTEMPTS,
        backoff: {
          type: 'exponential',
          delay: this.config.env.JOB_BACKOFF_MS,
        },
        removeOnComplete: 50,
        removeOnFail: false,
      },
    );

    return {
      job: updatedJob,
      reused: false,
      message: 'Failed processing job re-queued from last completed checkpoint.',
    };
  }

  async listAuthorizedJobs(authorizedCourseIds: string[], statusFilter?: JobStatus) {
    return this.prisma.lectureJob.findMany({
      where: {
        lecture: { courseId: { in: authorizedCourseIds } },
        ...(statusFilter ? { status: statusFilter } : {}),
      },
      include: {
        lecture: {
          select: {
            id: true,
            title: true,
            courseId: true,
            status: true,
            course: { select: { code: true, title: true } },
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
      take: 50,
    });
  }
}
