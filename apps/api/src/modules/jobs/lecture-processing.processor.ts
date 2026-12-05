import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { LECTURE_PROCESSING_QUEUE, LectureProcessJobPayload } from './jobs.constants';
import { LecturePipelineRunner } from './lecture-pipeline.runner';

@Processor(LECTURE_PROCESSING_QUEUE, {
  concurrency: Number(process.env.JOB_CONCURRENCY || 2),
})
export class LectureProcessingProcessor extends WorkerHost {
  private readonly logger = new Logger(LectureProcessingProcessor.name);

  constructor(private readonly runner: LecturePipelineRunner) {
    super();
  }

  async process(job: Job<LectureProcessJobPayload>): Promise<void> {
    this.logger.log(
      `Processing BullMQ job ${job.id} for lecture ${job.data.lectureId} (attempt ${job.attemptsMade + 1})`,
    );
    await this.runner.execute(job.data.lectureJobId);
  }
}
