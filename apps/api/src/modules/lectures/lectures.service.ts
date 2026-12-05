import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  PayloadTooLargeException,
} from '@nestjs/common';
import { LectureStatus, NoteType, TranscriptType } from '@prisma/client';
import * as path from 'path';
import { AppConfigService } from '../../common/config/app-config.service';
import { PrismaService } from '../../common/prisma/prisma.service';
import { StorageService } from '../../common/storage/storage.service';
import { AuthenticatedUser } from '../auth/auth.types';
import { LectureQueueService } from '../jobs/lecture-queue.service';
import { ILmsProvider, LMS_PROVIDER } from '../lms/lms.interface';

const ALLOWED_MEDIA_EXTENSIONS = new Set([
  '.mp3',
  '.wav',
  '.m4a',
  '.ogg',
  '.flac',
  '.mpeg',
  '.mpga',
  '.webm',
  '.aac',
  '.mp4',
  '.mkv',
  '.mov',
  '.avi',
]);

const ALLOWED_MIME_PREFIXES = ['audio/', 'video/', 'application/octet-stream'];

@Injectable()
export class LecturesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: AppConfigService,
    private readonly storage: StorageService,
    private readonly queueService: LectureQueueService,
    @Inject(LMS_PROVIDER) private readonly lmsProvider: ILmsProvider,
  ) {}

  async assertCourseReadAccess(user: AuthenticatedUser, courseId: string): Promise<void> {
    const allowed = await this.lmsProvider.isUserAuthorizedForCourse(user.id, user.role, courseId);
    if (!allowed) {
      throw new ForbiddenException({
        code: 'COURSE_ACCESS_DENIED',
        message: 'You are not authorized to access lectures for this course.',
      });
    }
  }

  async assertCourseManageAccess(user: AuthenticatedUser, courseId: string): Promise<void> {
    const allowed = await this.lmsProvider.canManageCourseLectures(user.id, user.role, courseId);
    if (!allowed) {
      throw new ForbiddenException({
        code: 'LECTURE_MANAGEMENT_DENIED',
        message: 'Only authorized course lecturers or administrators can manage lecture recordings.',
      });
    }
  }

  async getAuthorizedLectureOrThrow(user: AuthenticatedUser, lectureId: string) {
    const lecture = await this.prisma.lecture.findUnique({
      where: { id: lectureId },
      include: { course: true },
    });
    if (!lecture) {
      throw new NotFoundException({ code: 'LECTURE_NOT_FOUND', message: 'Lecture not found.' });
    }
    await this.assertCourseReadAccess(user, lecture.courseId);
    return lecture;
  }

  async listAuthorizedLectures(user: AuthenticatedUser, courseId?: string) {
    const authorizedCourses = await this.lmsProvider.getAuthorizedCourses(user.id, user.role);
    const authorizedIds = authorizedCourses.map((c) => c.id);

    if (courseId) {
      if (!authorizedIds.includes(courseId)) {
        throw new ForbiddenException({
          code: 'COURSE_ACCESS_DENIED',
          message: 'You are not enrolled in the requested course.',
        });
      }
    }

    const filterIds = courseId ? [courseId] : authorizedIds;
    const lectures = await this.prisma.lecture.findMany({
      where: { courseId: { in: filterIds } },
      include: {
        course: { select: { id: true, code: true, title: true } },
        jobs: { orderBy: { createdAt: 'desc' }, take: 1 },
        _count: {
          select: {
            topics: true,
            announcements: true,
            assignments: true,
            quizQuestions: true,
            flashcards: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return { lectures };
  }

  async registerLecture(
    user: AuthenticatedUser,
    input: {
      courseId: string;
      title: string;
      description?: string;
      lecturerRef?: string;
      externalLmsLectureId?: string;
    },
  ) {
    await this.assertCourseManageAccess(user, input.courseId);

    const course = await this.prisma.course.findUnique({ where: { id: input.courseId } });
    if (!course) {
      throw new NotFoundException({ code: 'COURSE_NOT_FOUND', message: 'Course not found.' });
    }

    const lecture = await this.prisma.lecture.create({
      data: {
        courseId: input.courseId,
        title: input.title.trim(),
        description: input.description?.trim() ?? null,
        lecturerRef: input.lecturerRef?.trim() ?? user.fullName,
        externalLmsLectureId: input.externalLmsLectureId ?? null,
        status: LectureStatus.REGISTERED,
      },
      include: { course: { select: { id: true, code: true, title: true } } },
    });

    return { lecture };
  }

  async uploadRecording(
    user: AuthenticatedUser,
    lectureId: string,
    file: Express.Multer.File | undefined,
  ) {
    const lecture = await this.prisma.lecture.findUnique({ where: { id: lectureId } });
    if (!lecture) {
      throw new NotFoundException({ code: 'LECTURE_NOT_FOUND', message: 'Lecture not found.' });
    }
    await this.assertCourseManageAccess(user, lecture.courseId);

    if (!file || !file.buffer || file.size === 0) {
      throw new BadRequestException({
        code: 'MISSING_OR_EMPTY_FILE',
        message: 'A non-empty audio or video file is required.',
      });
    }

    if (file.size > this.config.maxUploadBytes) {
      throw new PayloadTooLargeException({
        code: 'FILE_TOO_LARGE',
        message: `Uploaded file exceeds the maximum allowed size of ${this.config.env.MAX_UPLOAD_SIZE_MB} MB.`,
      });
    }

    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_MEDIA_EXTENSIONS.has(ext)) {
      throw new BadRequestException({
        code: 'UNSUPPORTED_MEDIA_FORMAT',
        message: `File extension '${ext || 'none'}' is not supported. Allowed: ${Array.from(ALLOWED_MEDIA_EXTENSIONS).join(', ')}`,
      });
    }

    const mimeAllowed = ALLOWED_MIME_PREFIXES.some((prefix) => file.mimetype.startsWith(prefix));
    if (!mimeAllowed) {
      throw new BadRequestException({
        code: 'UNSUPPORTED_MIME_TYPE',
        message: `MIME type '${file.mimetype}' is not a valid audio or video format.`,
      });
    }

    const stored = await this.storage.saveLectureMedia(
      lecture.id,
      file.originalname,
      file.buffer,
      file.mimetype,
    );

    const updated = await this.prisma.lecture.update({
      where: { id: lecture.id },
      data: {
        originalFileName: file.originalname,
        mimeType: file.mimetype,
        fileSizeBytes: stored.sizeBytes,
        contentHash: stored.contentHash,
        storageKey: stored.storageKey,
        status: LectureStatus.UPLOADED,
      },
    });

    return {
      lecture: updated,
      upload: {
        originalFileName: file.originalname,
        sizeBytes: stored.sizeBytes,
        contentHash: stored.contentHash,
        storageDriver: this.config.env.STORAGE_DRIVER,
      },
    };
  }

  async startProcessing(user: AuthenticatedUser, lectureId: string, forceReprocess = false) {
    const lecture = await this.prisma.lecture.findUnique({ where: { id: lectureId } });
    if (!lecture) {
      throw new NotFoundException({ code: 'LECTURE_NOT_FOUND', message: 'Lecture not found.' });
    }
    await this.assertCourseManageAccess(user, lecture.courseId);
    return this.queueService.enqueueLectureProcessing(lectureId, forceReprocess);
  }

  async retryProcessing(user: AuthenticatedUser, lectureId: string) {
    const lecture = await this.prisma.lecture.findUnique({ where: { id: lectureId } });
    if (!lecture) {
      throw new NotFoundException({ code: 'LECTURE_NOT_FOUND', message: 'Lecture not found.' });
    }
    await this.assertCourseManageAccess(user, lecture.courseId);
    return this.queueService.retryFailedLectureJob(lectureId);
  }

  async getStatus(user: AuthenticatedUser, lectureId: string) {
    const lecture = await this.getAuthorizedLectureOrThrow(user, lectureId);
    const jobs = await this.prisma.lectureJob.findMany({
      where: { lectureId: lecture.id },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });
    const latestJob = jobs[0] ?? null;

    return {
      lectureId: lecture.id,
      title: lecture.title,
      courseCode: lecture.course.code,
      status: lecture.status,
      durationSeconds: lecture.durationSeconds,
      isDemoCached: lecture.isDemoCached,
      latestJob,
      jobHistory: jobs,
    };
  }

  async getTranscript(user: AuthenticatedUser, lectureId: string) {
    const lecture = await this.getAuthorizedLectureOrThrow(user, lectureId);
    const transcripts = await this.prisma.transcript.findMany({
      where: { lectureId: lecture.id },
      include: {
        segments: { orderBy: { segmentIndex: 'asc' } },
      },
      orderBy: [{ version: 'desc' }, { createdAt: 'desc' }],
    });

    const original = transcripts.find((t) => t.type === TranscriptType.ORIGINAL) ?? null;
    const cleanAcademic = transcripts.find((t) => t.type === TranscriptType.CLEAN_ACADEMIC) ?? null;

    return {
      lectureId: lecture.id,
      title: lecture.title,
      original,
      cleanAcademic,
      versionsCount: transcripts.length,
    };
  }

  async getNotes(user: AuthenticatedUser, lectureId: string) {
    const lecture = await this.getAuthorizedLectureOrThrow(user, lectureId);
    const detailed = await this.prisma.lectureNote.findFirst({
      where: { lectureId: lecture.id, noteType: NoteType.DETAILED },
      orderBy: { version: 'desc' },
    });
    return { lectureId: lecture.id, title: lecture.title, detailedNotes: detailed };
  }

  async getSummary(user: AuthenticatedUser, lectureId: string) {
    const lecture = await this.getAuthorizedLectureOrThrow(user, lectureId);
    const summary = await this.prisma.lectureNote.findFirst({
      where: { lectureId: lecture.id, noteType: NoteType.SUMMARY },
      orderBy: { version: 'desc' },
    });
    return { lectureId: lecture.id, title: lecture.title, summary };
  }

  async getTopics(user: AuthenticatedUser, lectureId: string) {
    const lecture = await this.getAuthorizedLectureOrThrow(user, lectureId);
    const topics = await this.prisma.lectureTopic.findMany({
      where: { lectureId: lecture.id },
      orderBy: { orderIndex: 'asc' },
    });
    return { lectureId: lecture.id, title: lecture.title, topics };
  }

  async getAnnouncementsAndAssignments(user: AuthenticatedUser, lectureId: string) {
    const lecture = await this.getAuthorizedLectureOrThrow(user, lectureId);
    const [announcements, assignments] = await Promise.all([
      this.prisma.lectureAnnouncement.findMany({
        where: { lectureId: lecture.id },
        orderBy: { sourceTimestamp: 'asc' },
      }),
      this.prisma.lectureAssignment.findMany({
        where: { lectureId: lecture.id },
        orderBy: { sourceTimestamp: 'asc' },
      }),
    ]);
    return { lectureId: lecture.id, title: lecture.title, announcements, assignments };
  }
}
