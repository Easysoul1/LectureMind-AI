import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { CurrentUser } from '../auth/auth.decorators';
import { AuthenticatedUser } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AssessmentService } from './assessment.service';

const countSchema = z.object({
  count: z.coerce.number().int().min(2).max(20).optional().default(6),
});

const evaluateSchema = z.object({
  studentAnswer: z.string().min(1).max(2000),
});

type CountDto = z.infer<typeof countSchema>;
type EvaluateDto = z.infer<typeof evaluateSchema>;

@ApiTags('Revision & Assessment')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('lectures/:id')
export class AssessmentController {
  constructor(private readonly assessmentService: AssessmentService) {}

  @Post('quiz')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Generate grounded practice quiz questions for a lecture' })
  generateQuiz(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') lectureId: string,
    @Body(new ZodValidationPipe(countSchema)) body: CountDto,
  ) {
    return this.assessmentService.generateQuiz(user, lectureId, body.count);
  }

  @Get('quiz')
  @ApiOperation({ summary: 'Retrieve practice quiz questions for a lecture' })
  getQuiz(@CurrentUser() user: AuthenticatedUser, @Param('id') lectureId: string) {
    return this.assessmentService.getQuiz(user, lectureId);
  }

  @Post('quiz/:questionId/evaluate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Evaluate a student answer against lecture material and identify revision topics' })
  evaluateAnswer(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') lectureId: string,
    @Param('questionId') questionId: string,
    @Body(new ZodValidationPipe(evaluateSchema)) body: EvaluateDto,
  ) {
    return this.assessmentService.evaluateAnswer(user, lectureId, questionId, body.studentAnswer);
  }

  @Post('flashcards')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Generate grounded revision flashcards for a lecture' })
  generateFlashcards(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') lectureId: string,
    @Body(new ZodValidationPipe(countSchema)) body: CountDto,
  ) {
    return this.assessmentService.generateFlashcards(user, lectureId, body.count);
  }

  @Get('flashcards')
  @ApiOperation({ summary: 'Retrieve flashcards for a lecture' })
  getFlashcards(@CurrentUser() user: AuthenticatedUser, @Param('id') lectureId: string) {
    return this.assessmentService.getFlashcards(user, lectureId);
  }
}
