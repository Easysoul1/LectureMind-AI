import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { AiServiceClient } from '../../common/ai-client/ai-service.client';
import { StorageService } from '../../common/storage/storage.service';
import { LECTURE_PROCESSING_QUEUE } from './jobs.constants';
import { JobsController } from './jobs.controller';
import { LecturePipelineRunner } from './lecture-pipeline.runner';
import { LectureProcessingProcessor } from './lecture-processing.processor';
import { LectureQueueService } from './lecture-queue.service';

@Module({
  imports: [
    BullModule.registerQueue({
      name: LECTURE_PROCESSING_QUEUE,
    }),
  ],
  controllers: [JobsController],
  providers: [
    AiServiceClient,
    StorageService,
    LecturePipelineRunner,
    LectureQueueService,
    LectureProcessingProcessor,
  ],
  exports: [LectureQueueService, LecturePipelineRunner, AiServiceClient, StorageService],
})
export class JobsModule {}
