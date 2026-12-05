import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { memoryStorage } from 'multer';
import { z } from 'zod';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { CurrentUser } from '../auth/auth.decorators';
import { AuthenticatedUser } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { LecturesService } from './lectures.service';

const createLectureSchema = z.object({
  courseId: z.string().min(1),
  title: z.string().min(3).max(200),
  description: z.string().max(1000).optional(),
  lecturerRef: z.string().max(150).optional(),
  externalLmsLectureId: z.string().max(150).optional(),
});

const processLectureSchema = z.object({
  forceReprocess: z.boolean().optional().default(false),
});

type CreateLectureDto = z.infer<typeof createLectureSchema>;
type ProcessLectureDto = z.infer<typeof processLectureSchema>;

@ApiTags('Lectures')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('lectures')
export class LecturesController {
  constructor(private readonly lecturesService: LecturesService) {}

  @Get()
  @ApiOperation({ summary: 'List authorized lectures for the authenticated user' })
  @ApiQuery({ name: 'courseId', required: false })
  listLectures(
    @CurrentUser() user: AuthenticatedUser,
    @Query('courseId') courseId?: string,
  ) {
    return this.lecturesService.listAuthorizedLectures(user, courseId);
  }

  @Post()
  @ApiOperation({ summary: 'Register a new lecture under an authorized course' })
  registerLecture(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(createLectureSchema)) body: CreateLectureDto,
  ) {
    return this.lecturesService.registerLecture(user, body);
  }

  @Post(':id/upload')
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload an audio or video recording for a registered lecture' })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: {
        fileSize: Number(process.env.MAX_UPLOAD_SIZE_MB || 250) * 1024 * 1024,
      },
    }),
  )
  uploadRecording(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.lecturesService.uploadRecording(user, id, file);
  }

  @Post(':id/process')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: 'Start asynchronous idempotent lecture processing' })
  processLecture(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(processLectureSchema)) body: ProcessLectureDto,
  ) {
    return this.lecturesService.startProcessing(user, id, body.forceReprocess);
  }

  @Post(':id/retry')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: 'Retry a failed lecture processing job from its last checkpoint' })
  retryLecture(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.lecturesService.retryProcessing(user, id);
  }

  @Get(':id/status')
  @ApiOperation({ summary: 'Retrieve lecture processing status, progress, and job history' })
  getStatus(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.lecturesService.getStatus(user, id);
  }

  @Get(':id/transcript')
  @ApiOperation({ summary: 'Retrieve both verbatim Original Transcript and Clean Academic Transcript' })
  getTranscript(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.lecturesService.getTranscript(user, id);
  }

  @Get(':id/notes')
  @ApiOperation({ summary: 'Retrieve structured Detailed Lecture Notes' })
  getNotes(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.lecturesService.getNotes(user, id);
  }

  @Get(':id/summary')
  @ApiOperation({ summary: 'Retrieve independent Concise Summary' })
  getSummary(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.lecturesService.getSummary(user, id);
  }

  @Get(':id/topics')
  @ApiOperation({ summary: 'Retrieve segmented academic lecture topics with timestamps' })
  getTopics(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.lecturesService.getTopics(user, id);
  }

  @Get(':id/announcements')
  @ApiOperation({ summary: 'Retrieve extracted lecturer announcements and assignment instructions' })
  getAnnouncements(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.lecturesService.getAnnouncementsAndAssignments(user, id);
  }
}
