import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { CurrentUser } from '../auth/auth.decorators';
import { AuthenticatedUser } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RagService } from './rag.service';

const askSchema = z.object({
  question: z.string().min(2).max(1000),
  conversationId: z.string().optional(),
});

const searchQuerySchema = z.object({
  q: z.string().min(2).max(300),
});

type AskDto = z.infer<typeof askSchema>;
type SearchQueryDto = z.infer<typeof searchQuerySchema>;

@ApiTags('RAG & AI Assistant')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller()
export class RagController {
  constructor(private readonly ragService: RagService) {}

  @Post('lectures/:id/ask')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Ask a grounded question about an authorized lecture with timestamp citations' })
  askLecture(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') lectureId: string,
    @Body(new ZodValidationPipe(askSchema)) body: AskDto,
  ) {
    return this.ragService.askAboutLecture(user, lectureId, body.question, body.conversationId);
  }

  @Get('lectures/:id/conversations')
  @ApiOperation({ summary: 'Retrieve the authenticated student private AI chat history for a lecture' })
  getConversations(@CurrentUser() user: AuthenticatedUser, @Param('id') lectureId: string) {
    return this.ragService.getPrivateLectureConversations(user, lectureId);
  }

  @Post('courses/:id/ask')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Ask a grounded question across all authorized lectures in a course' })
  askCourse(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') courseId: string,
    @Body(new ZodValidationPipe(askSchema)) body: AskDto,
  ) {
    return this.ragService.askAcrossCourse(user, courseId, body.question, body.conversationId);
  }

  @Get('courses/:id/search')
  @ApiOperation({ summary: 'Semantic search across authorized lectures in a course' })
  @ApiQuery({ name: 'q', required: true, description: 'Search query' })
  searchCourse(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') courseId: string,
    @Query(new ZodValidationPipe(searchQuerySchema)) query: SearchQueryDto,
  ) {
    return this.ragService.searchCourseContent(user, courseId, query.q);
  }
}
