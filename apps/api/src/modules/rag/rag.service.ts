import { ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { MessageRole, Prisma } from '@prisma/client';
import { AiServiceClient } from '../../common/ai-client/ai-service.client';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AuthenticatedUser } from '../auth/auth.types';
import { ILmsProvider, LMS_PROVIDER } from '../lms/lms.interface';
import { TelemetryService } from '../telemetry/telemetry.service';

export interface VectorHitRow {
  id: string;
  lecture_id: string;
  lecture_title: string;
  course_id: string;
  segment_id: string | null;
  source_type: string;
  content: string;
  topic: string | null;
  start_seconds: number;
  end_seconds: number;
  similarity: number;
}

@Injectable()
export class RagService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly aiClient: AiServiceClient,
    private readonly telemetry: TelemetryService,
    @Inject(LMS_PROVIDER) private readonly lmsProvider: ILmsProvider,
  ) {}

  /**
   * Retrieve semantically matching chunks STRICTLY filtered by pre-verified
   * authorized course IDs BEFORE vector ranking.
   */
  async retrieveAuthorizedChunks(params: {
    query: string;
    authorizedCourseIds: string[];
    lectureId?: string;
    limit?: number;
  }): Promise<VectorHitRow[]> {
    if (params.authorizedCourseIds.length === 0) {
      return [];
    }

    const limit = Math.min(Math.max(params.limit ?? 6, 1), 20);
    const embedRes = await this.aiClient.generateEmbeddings([params.query]);
    await this.telemetry.recordUsage(params.lectureId ?? null, embedRes.usage);

    const queryVec = embedRes.embeddings[0];
    if (!queryVec || queryVec.length === 0) {
      return [];
    }

    const vectorLiteral = `[${queryVec.join(',')}]`;

    if (params.lectureId) {
      return this.prisma.$queryRaw<VectorHitRow[]>`
        SELECT
          le.id,
          le.lecture_id,
          l.title AS lecture_title,
          le.course_id,
          le.segment_id,
          le.source_type::text AS source_type,
          le.content,
          le.topic,
          le.start_seconds,
          le.end_seconds,
          (1 - (le.embedding <=> ${vectorLiteral}::vector))::float AS similarity
        FROM lecture_embeddings le
        INNER JOIN lectures l ON l.id = le.lecture_id
        WHERE le.course_id = ANY(${params.authorizedCourseIds}::text[])
          AND le.lecture_id = ${params.lectureId}
          AND le.embedding IS NOT NULL
        ORDER BY le.embedding <=> ${vectorLiteral}::vector ASC
        LIMIT ${limit}
      `;
    }

    return this.prisma.$queryRaw<VectorHitRow[]>`
      SELECT
        le.id,
        le.lecture_id,
        l.title AS lecture_title,
        le.course_id,
        le.segment_id,
        le.source_type::text AS source_type,
        le.content,
        le.topic,
        le.start_seconds,
        le.end_seconds,
        (1 - (le.embedding <=> ${vectorLiteral}::vector))::float AS similarity
      FROM lecture_embeddings le
      INNER JOIN lectures l ON l.id = le.lecture_id
      WHERE le.course_id = ANY(${params.authorizedCourseIds}::text[])
        AND le.embedding IS NOT NULL
      ORDER BY le.embedding <=> ${vectorLiteral}::vector ASC
      LIMIT ${limit}
    `;
  }

  async askAboutLecture(
    user: AuthenticatedUser,
    lectureId: string,
    question: string,
    conversationId?: string,
  ) {
    const lecture = await this.prisma.lecture.findUnique({ where: { id: lectureId } });
    if (!lecture) {
      throw new NotFoundException({ code: 'LECTURE_NOT_FOUND', message: 'Lecture not found.' });
    }

    const allowed = await this.lmsProvider.isUserAuthorizedForCourse(
      user.id,
      user.role,
      lecture.courseId,
    );
    if (!allowed) {
      throw new ForbiddenException({
        code: 'COURSE_ACCESS_DENIED',
        message: 'You are not enrolled in the course for this lecture.',
      });
    }

    const hits = await this.retrieveAuthorizedChunks({
      query: question,
      authorizedCourseIds: [lecture.courseId],
      lectureId: lecture.id,
      limit: 6,
    });

    const ragRes = await this.aiClient.askRag({
      question,
      retrieved_chunks: hits,
      allow_general_knowledge_distinction: true,
    });

    if (ragRes.usage) {
      await this.telemetry.recordUsage(lecture.id, ragRes.usage);
    }

    // Persist private student conversation strictly owned by user.id
    const convo = await this.resolveOrCreateConversation({
      userId: user.id,
      courseId: lecture.courseId,
      lectureId: lecture.id,
      conversationId,
      title: question.slice(0, 80),
    });

    await this.prisma.$transaction([
      this.prisma.aiMessage.create({
        data: {
          conversationId: convo.id,
          role: MessageRole.USER,
          content: question,
        },
      }),
      this.prisma.aiMessage.create({
        data: {
          conversationId: convo.id,
          role: MessageRole.ASSISTANT,
          content: ragRes.answer,
          generalExplanation: ragRes.general_explanation,
          grounded: ragRes.grounded,
          sourcesJson: ragRes.sources as unknown as Prisma.InputJsonValue,
          provider: ragRes.provider,
          model: ragRes.model,
        },
      }),
    ]);

    return {
      conversationId: convo.id,
      answer: ragRes.answer,
      generalExplanation: ragRes.general_explanation,
      sources: ragRes.sources.map((s) => ({
        lectureId: s.lecture_id,
        lectureTitle: s.lecture_title ?? lecture.title,
        segmentId: s.segment_id ?? null,
        timestamp: s.timestamp,
        topic: s.topic ?? null,
        excerpt: s.excerpt ?? null,
      })),
      grounded: ragRes.grounded,
      insufficientContext: ragRes.insufficient_context,
      provider: ragRes.provider,
      model: ragRes.model,
    };
  }

  async askAcrossCourse(
    user: AuthenticatedUser,
    courseId: string,
    question: string,
    conversationId?: string,
  ) {
    const allowed = await this.lmsProvider.isUserAuthorizedForCourse(user.id, user.role, courseId);
    if (!allowed) {
      throw new ForbiddenException({
        code: 'COURSE_ACCESS_DENIED',
        message: 'You are not authorized to query this course.',
      });
    }

    const hits = await this.retrieveAuthorizedChunks({
      query: question,
      authorizedCourseIds: [courseId],
      limit: 8,
    });

    const ragRes = await this.aiClient.askRag({
      question,
      retrieved_chunks: hits,
      allow_general_knowledge_distinction: true,
    });

    if (ragRes.usage) {
      await this.telemetry.recordUsage(null, ragRes.usage);
    }

    const convo = await this.resolveOrCreateConversation({
      userId: user.id,
      courseId,
      lectureId: null,
      conversationId,
      title: question.slice(0, 80),
    });

    await this.prisma.$transaction([
      this.prisma.aiMessage.create({
        data: { conversationId: convo.id, role: MessageRole.USER, content: question },
      }),
      this.prisma.aiMessage.create({
        data: {
          conversationId: convo.id,
          role: MessageRole.ASSISTANT,
          content: ragRes.answer,
          generalExplanation: ragRes.general_explanation,
          grounded: ragRes.grounded,
          sourcesJson: ragRes.sources as unknown as Prisma.InputJsonValue,
          provider: ragRes.provider,
          model: ragRes.model,
        },
      }),
    ]);

    return {
      conversationId: convo.id,
      answer: ragRes.answer,
      generalExplanation: ragRes.general_explanation,
      sources: ragRes.sources.map((s) => ({
        lectureId: s.lecture_id,
        lectureTitle: s.lecture_title ?? null,
        segmentId: s.segment_id ?? null,
        timestamp: s.timestamp,
        topic: s.topic ?? null,
        excerpt: s.excerpt ?? null,
      })),
      grounded: ragRes.grounded,
      insufficientContext: ragRes.insufficient_context,
      provider: ragRes.provider,
      model: ragRes.model,
    };
  }

  async searchCourseContent(user: AuthenticatedUser, courseId: string, query: string) {
    const allowed = await this.lmsProvider.isUserAuthorizedForCourse(user.id, user.role, courseId);
    if (!allowed) {
      throw new ForbiddenException({
        code: 'COURSE_ACCESS_DENIED',
        message: 'You are not authorized to search this course.',
      });
    }

    const semanticHits = await this.retrieveAuthorizedChunks({
      query,
      authorizedCourseIds: [courseId],
      limit: 10,
    });

    return {
      courseId,
      query,
      results: semanticHits.map((hit) => ({
        lectureId: hit.lecture_id,
        lectureTitle: hit.lecture_title,
        segmentId: hit.segment_id,
        topic: hit.topic,
        timestamp: hit.start_seconds,
        endTimestamp: hit.end_seconds,
        excerpt: hit.content,
        similarity: Number(hit.similarity.toFixed(4)),
      })),
    };
  }

  async getPrivateLectureConversations(user: AuthenticatedUser, lectureId: string) {
    const lecture = await this.prisma.lecture.findUnique({ where: { id: lectureId } });
    if (!lecture) {
      throw new NotFoundException({ code: 'LECTURE_NOT_FOUND', message: 'Lecture not found.' });
    }
    const allowed = await this.lmsProvider.isUserAuthorizedForCourse(
      user.id,
      user.role,
      lecture.courseId,
    );
    if (!allowed) {
      throw new ForbiddenException({
        code: 'COURSE_ACCESS_DENIED',
        message: 'You are not authorized to access this lecture.',
      });
    }

    // Strictly scoped to user.id so no student can view another student's private AI chat
    const conversations = await this.prisma.aiConversation.findMany({
      where: { userId: user.id, lectureId },
      include: { messages: { orderBy: { createdAt: 'asc' } } },
      orderBy: { updatedAt: 'desc' },
    });

    return { conversations };
  }

  private async resolveOrCreateConversation(params: {
    userId: string;
    courseId: string;
    lectureId: string | null;
    conversationId?: string;
    title: string;
  }) {
    if (params.conversationId) {
      const existing = await this.prisma.aiConversation.findFirst({
        where: { id: params.conversationId, userId: params.userId },
      });
      if (existing) {
        return existing;
      }
    }
    return this.prisma.aiConversation.create({
      data: {
        userId: params.userId,
        courseId: params.courseId,
        lectureId: params.lectureId,
        title: params.title,
      },
    });
  }
}
