import { BadRequestException, ForbiddenException, PayloadTooLargeException } from '@nestjs/common';
import { LectureStatus, UserRole } from '@prisma/client';
import { AppConfigService } from '../../common/config/app-config.service';
import { PrismaService } from '../../common/prisma/prisma.service';
import { StorageService } from '../../common/storage/storage.service';
import { AuthenticatedUser } from '../auth/auth.types';
import { LectureQueueService } from '../jobs/lecture-queue.service';
import { ILmsProvider } from '../lms/lms.interface';
import { LecturesService } from './lectures.service';

describe('LecturesService (Unit)', () => {
  const lecturer: AuthenticatedUser = {
    id: 'user-lec-1',
    email: 'lecturer@dlc.ui.edu.ng',
    fullName: 'Dr. Adeyemi',
    role: UserRole.LECTURER,
    externalLmsId: 'lms-lec-1',
  };

  const student: AuthenticatedUser = {
    id: 'user-stu-1',
    email: 'student.ade@dlc.ui.edu.ng',
    fullName: 'Adebayo',
    role: UserRole.STUDENT,
    externalLmsId: 'lms-stu-1',
  };

  let prisma: {
    lecture: { findUnique: jest.Mock; create: jest.Mock; update: jest.Mock; findMany: jest.Mock };
    course: { findUnique: jest.Mock };
  };
  let storage: { saveLectureMedia: jest.Mock };
  let queueService: { enqueueLectureProcessing: jest.Mock; retryFailedLectureJob: jest.Mock };
  let lmsProvider: jest.Mocked<ILmsProvider>;
  let service: LecturesService;

  beforeEach(() => {
    process.env.MAX_UPLOAD_SIZE_MB = '1'; // 1 MB limit for fast validation testing
    const config = new AppConfigService();

    prisma = {
      lecture: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        findMany: jest.fn(),
      },
      course: { findUnique: jest.fn() },
    };
    storage = { saveLectureMedia: jest.fn() };
    queueService = {
      enqueueLectureProcessing: jest.fn(),
      retryFailedLectureJob: jest.fn(),
    };
    lmsProvider = {
      getAuthorizedCourses: jest.fn(),
      isUserAuthorizedForCourse: jest.fn(),
      canManageCourseLectures: jest.fn(),
      getCourseVocabulary: jest.fn(),
    };

    service = new LecturesService(
      prisma as unknown as PrismaService,
      config,
      storage as unknown as StorageService,
      queueService as unknown as LectureQueueService,
      lmsProvider,
    );
  });

  it('blocks unauthorized student from accessing another course lecture', async () => {
    prisma.lecture.findUnique.mockResolvedValue({
      id: 'lec-mat-1',
      courseId: 'course-mat202',
      title: 'Eigenvalues',
      course: { id: 'course-mat202', code: 'MAT202', title: 'Linear Algebra' },
    });
    lmsProvider.isUserAuthorizedForCourse.mockResolvedValue(false);

    await expect(service.getAuthorizedLectureOrThrow(student, 'lec-mat-1')).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('blocks students from registering or uploading lectures', async () => {
    lmsProvider.canManageCourseLectures.mockResolvedValue(false);

    await expect(
      service.registerLecture(student, { courseId: 'course-csc201', title: 'Week 1 Recursion' }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('rejects unsupported file extensions and oversized uploads', async () => {
    prisma.lecture.findUnique.mockResolvedValue({
      id: 'lec-1',
      courseId: 'course-csc201',
      status: LectureStatus.REGISTERED,
    });
    lmsProvider.canManageCourseLectures.mockResolvedValue(true);

    const pdfFile = {
      originalname: 'slides.pdf',
      mimetype: 'application/pdf',
      size: 1024,
      buffer: Buffer.from('pdf-data'),
    } as Express.Multer.File;

    await expect(service.uploadRecording(lecturer, 'lec-1', pdfFile)).rejects.toThrow(
      BadRequestException,
    );

    const bigMp3 = {
      originalname: 'huge.mp3',
      mimetype: 'audio/mpeg',
      size: 2 * 1024 * 1024, // 2 MB > 1 MB limit
      buffer: Buffer.alloc(10),
    } as Express.Multer.File;

    await expect(service.uploadRecording(lecturer, 'lec-1', bigMp3)).rejects.toThrow(
      PayloadTooLargeException,
    );
  });

  it('validates and stores a valid mp3 upload and transitions status to UPLOADED', async () => {
    prisma.lecture.findUnique.mockResolvedValue({
      id: 'lec-1',
      courseId: 'course-csc201',
      status: LectureStatus.REGISTERED,
    });
    lmsProvider.canManageCourseLectures.mockResolvedValue(true);
    storage.saveLectureMedia.mockResolvedValue({
      storageKey: 'lectures/lec-1/original_abc123.mp3',
      localFilePath: '/tmp/original_abc123.mp3',
      contentHash: 'abc123sha256',
      sizeBytes: 2048,
    });
    prisma.lecture.update.mockResolvedValue({
      id: 'lec-1',
      status: LectureStatus.UPLOADED,
      contentHash: 'abc123sha256',
      storageKey: 'lectures/lec-1/original_abc123.mp3',
    });

    const validMp3 = {
      originalname: 'csc201_week1.mp3',
      mimetype: 'audio/mpeg',
      size: 2048,
      buffer: Buffer.alloc(2048, 1),
    } as Express.Multer.File;

    const result = await service.uploadRecording(lecturer, 'lec-1', validMp3);
    expect(result.lecture.status).toBe(LectureStatus.UPLOADED);
    expect(result.upload.contentHash).toBe('abc123sha256');
  });
});
