import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { CurrentUser } from '../auth/auth.decorators';
import { AuthenticatedUser } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CoursesService } from './courses.service';

const vocabularySchema = z.object({
  vocabulary: z.array(z.string().min(1).max(100)).min(1).max(100),
});

type VocabularyDto = z.infer<typeof vocabularySchema>;

@ApiTags('Courses')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('courses')
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) {}

  @Get()
  @ApiOperation({ summary: 'List courses authorized for the authenticated user via LMS integration' })
  listCourses(@CurrentUser() user: AuthenticatedUser) {
    return this.coursesService.listAuthorizedCourses(user);
  }

  @Get(':id/vocabulary')
  @ApiOperation({ summary: 'Retrieve course-specific academic vocabulary used for Nigerian ASR prompting' })
  getVocabulary(@CurrentUser() user: AuthenticatedUser, @Param('id') courseId: string) {
    return this.coursesService.getCourseVocabulary(user, courseId);
  }

  @Patch(':id/vocabulary')
  @ApiOperation({ summary: 'Update course-specific academic vocabulary (Lecturer / Admin only)' })
  updateVocabulary(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') courseId: string,
    @Body(new ZodValidationPipe(vocabularySchema)) body: VocabularyDto,
  ) {
    return this.coursesService.updateCourseVocabulary(user, courseId, body.vocabulary);
  }

  @Post(':id/catch-up')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Generate a Course Catch-Up Report with study order, assignments, and concept map' })
  generateCatchUp(@CurrentUser() user: AuthenticatedUser, @Param('id') courseId: string) {
    return this.coursesService.generateCatchUpReport(user, courseId);
  }
}
