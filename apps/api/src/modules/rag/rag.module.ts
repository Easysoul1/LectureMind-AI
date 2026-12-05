import { Module } from '@nestjs/common';
import { JobsModule } from '../jobs/jobs.module';
import { RagController } from './rag.controller';
import { RagService } from './rag.service';

@Module({
  imports: [JobsModule],
  controllers: [RagController],
  providers: [RagService],
  exports: [RagService],
})
export class RagModule {}
