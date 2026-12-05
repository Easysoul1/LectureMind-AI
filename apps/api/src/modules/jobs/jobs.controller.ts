import { Controller, Get, Inject, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { JobStatus } from '@prisma/client';
import { CurrentUser } from '../auth/auth.decorators';
import { AuthenticatedUser } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ILmsProvider, LMS_PROVIDER } from '../lms/lms.interface';
import { LectureQueueService } from './lecture-queue.service';

@ApiTags('Jobs')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('jobs')
export class JobsController {
  constructor(
    private readonly queueService: LectureQueueService,
    @Inject(LMS_PROVIDER) private readonly lmsProvider: ILmsProvider,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List background lecture processing jobs for authorized courses' })
  @ApiQuery({ name: 'status', required: false, enum: JobStatus })
  async listJobs(
    @CurrentUser() user: AuthenticatedUser,
    @Query('status') status?: JobStatus,
  ) {
    const courses = await this.lmsProvider.getAuthorizedCourses(user.id, user.role);
    const courseIds = courses.map((c) => c.id);
    const validStatus =
      status && Object.values(JobStatus).includes(status) ? status : undefined;
    const jobs = await this.queueService.listAuthorizedJobs(courseIds, validStatus);
    return { jobs };
  }
}
