import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { LectureStatus, NoteType, Prisma } from '@prisma/client';
import { AiServiceClient } from '../../common/ai-client/ai-service.client';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AuthenticatedUser } from '../auth/auth.types';
import { ILmsProvider, LMS_PROVIDER } from '../lms/lms.interface';
import { TelemetryService } from '../telemetry/telemetry.service';

@Injectable()
export class CoursesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly aiClient: AiServiceClient,
    private readonly telemetry: TelemetryService,
    @Inject(LMS_PROVIDER) private readonly lmsProvider: ILmsProvider,
  ) {}

  async listAuthorizedCourses(user: AuthenticatedUser) {
    const courses = await this.lmsProvider.getAuthorizedCourses(user.id, user.role);
    return { courses };
  }

  async getCourseVocabulary(user: AuthenticatedUser, courseId: string) {
    const allowed = await this.lmsProvider.isUserAuthorizedForCourse(user.id, user.role, courseId);
    if (!allowed) {
      throw new ForbiddenException({
        code: 'COURSE_ACCESS_DENIED',
        message: 'You are not authorized to access this course.',
      });
    }
    const course = await this.prisma.course.findUnique({ where: { id: courseId } });
    if (!course) {
      throw new NotFoundException({ code: 'COURSE_NOT_FOUND', message: 'Course not found.' });
    }
    return {
      courseId: course.id,
      courseCode: course.code,
      vocabulary: Array.isArray(course.vocabularyJson) ? (course.vocabularyJson as string[]) : [],
    };
  }

  async updateCourseVocabulary(user: AuthenticatedUser, courseId: string, vocabulary: string[]) {
    const canManage = await this.lmsProvider.canManageCourseLectures(user.id, user.role, courseId);
    if (!canManage) {
      throw new ForbiddenException({
        code: 'COURSE_MANAGEMENT_DENIED',
        message: 'Only authorized course lecturers or administrators can update course vocabulary.',
      });
    }
    const cleaned = Array.from(new Set(vocabulary.map((v) => v.trim()).filter(Boolean)));
    const updated = await this.prisma.course.update({
      where: { id: courseId },
      data: { vocabularyJson: cleaned as Prisma.InputJsonValue },
    });
    return {
      courseId: updated.id,
      courseCode: updated.code,
      vocabulary: cleaned,
    };
  }

  async generateCatchUpReport(user: AuthenticatedUser, courseId: string) {
    const allowed = await this.lmsProvider.isUserAuthorizedForCourse(user.id, user.role, courseId);
    if (!allowed) {
      throw new ForbiddenException({
        code: 'COURSE_ACCESS_DENIED',
        message: 'You are not enrolled in this course.',
      });
    }

    const course = await this.prisma.course.findUnique({ where: { id: courseId } });
    if (!course) {
      throw new NotFoundException({ code: 'COURSE_NOT_FOUND', message: 'Course not found.' });
    }

    const completedLectures = await this.prisma.lecture.findMany({
      where: { courseId, status: LectureStatus.COMPLETED },
      include: {
        notes: { where: { noteType: NoteType.SUMMARY }, orderBy: { version: 'desc' }, take: 1 },
        topics: { orderBy: { orderIndex: 'asc' } },
        assignments: true,
      },
      orderBy: { createdAt: 'asc' },
    });

    if (completedLectures.length === 0) {
      throw new BadRequestException({
        code: 'NO_COMPLETED_LECTURES',
        message: 'No completed lectures are available yet to generate a catch-up report.',
      });
    }

    const report = await this.aiClient.generateCatchUp({
      course_id: course.id,
      course_code: course.code,
      course_title: course.title,
      lectures: completedLectures.map((lec) => {
        const summaryObj = (lec.notes[0]?.contentJson as Record<string, unknown> | undefined) ?? {};
        const overview =
          typeof summaryObj.lecture_overview === 'string'
            ? summaryObj.lecture_overview
            : lec.description ?? lec.title;
        return {
          lecture_id: lec.id,
          title: lec.title,
          created_at: lec.createdAt.toISOString(),
          summary_overview: overview,
          topics: lec.topics.map((t) => t.title),
          assignments: lec.assignments.map(
            (a) => `${a.title}: ${a.instructions}${a.dueDateStated ? ` (Due: ${a.dueDateStated})` : ''}`,
          ),
        };
      }),
    });

    if (report.usage) {
      await this.telemetry.recordUsage(null, report.usage);
    }

    return report;
  }
}
