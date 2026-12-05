import { INestApplication } from '@nestjs/common';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { LectureStatus, UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import request from 'supertest';
import { AiServiceClient } from '../../src/common/ai-client/ai-service.client';
import { AppConfigService } from '../../src/common/config/app-config.service';
import { GlobalHttpExceptionFilter } from '../../src/common/filters/http-exception.filter';
import { PrismaService } from '../../src/common/prisma/prisma.service';
import { StorageService } from '../../src/common/storage/storage.service';
import { AuthController } from '../../src/modules/auth/auth.controller';
import { AuthService } from '../../src/modules/auth/auth.service';
import { JwtAuthGuard } from '../../src/modules/auth/jwt-auth.guard';
import { RolesGuard } from '../../src/modules/auth/roles.guard';
import { LectureQueueService } from '../../src/modules/jobs/lecture-queue.service';
import { LecturesController } from '../../src/modules/lectures/lectures.controller';
import { LecturesService } from '../../src/modules/lectures/lectures.service';
import { ILmsProvider, LMS_PROVIDER } from '../../src/modules/lms/lms.interface';
import { RagController } from '../../src/modules/rag/rag.controller';
import { RagService } from '../../src/modules/rag/rag.service';
import { TelemetryService } from '../../src/modules/telemetry/telemetry.service';

describe('LectureMind API Integration (Supertest)', () => {
  let app: INestApplication;
  let jwtService: JwtService;
  let studentToken: string;
  let lecturerToken: string;

  const mockPrisma = {
    user: { findUnique: jest.fn() },
    course: { findUnique: jest.fn() },
    lecture: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    lectureJob: { findMany: jest.fn() },
    aiConversation: { create: jest.fn(), findFirst: jest.fn(), findMany: jest.fn() },
    aiMessage: { create: jest.fn() },
    $queryRaw: jest.fn(),
    $transaction: jest.fn((ops: Array<Promise<unknown>>) => Promise.all(ops)),
  };

  const mockLmsProvider: jest.Mocked<ILmsProvider> = {
    getAuthorizedCourses: jest.fn(),
    isUserAuthorizedForCourse: jest.fn(),
    canManageCourseLectures: jest.fn(),
    getCourseVocabulary: jest.fn(),
  };

  const mockAiClient = {
    generateEmbeddings: jest.fn(),
    askRag: jest.fn(),
  };

  const mockQueueService = {
    enqueueLectureProcessing: jest.fn(),
    retryFailedLectureJob: jest.fn(),
  };

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET = 'integration-test-jwt-secret-123456';

    const moduleRef = await Test.createTestingModule({
      imports: [
        JwtModule.register({
          secret: process.env.JWT_SECRET,
          signOptions: { expiresIn: '1h' },
        }),
      ],
      controllers: [AuthController, LecturesController, RagController],
      providers: [
        AppConfigService,
        AuthService,
        JwtAuthGuard,
        RolesGuard,
        LecturesService,
        RagService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: LMS_PROVIDER, useValue: mockLmsProvider },
        { provide: AiServiceClient, useValue: mockAiClient },
        { provide: LectureQueueService, useValue: mockQueueService },
        {
          provide: StorageService,
          useValue: {
            saveLectureMedia: jest.fn().mockResolvedValue({
              storageKey: 'lectures/lec-1/test.mp3',
              localFilePath: '/tmp/test.mp3',
              contentHash: 'sha256-test',
              sizeBytes: 128,
            }),
          },
        },
        { provide: TelemetryService, useValue: { recordUsage: jest.fn() } },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalFilters(new GlobalHttpExceptionFilter());
    await app.init();

    jwtService = moduleRef.get(JwtService);
    studentToken = await jwtService.signAsync({
      sub: 'stu-ade',
      email: 'student.ade@dlc.ui.edu.ng',
      fullName: 'Adebayo Ogunleye',
      role: UserRole.STUDENT,
      externalLmsId: 'ui-stu-201',
    });
    lecturerToken = await jwtService.signAsync({
      sub: 'lec-1',
      email: 'lecturer@dlc.ui.edu.ng',
      fullName: 'Dr. Olumide Adeyemi',
      role: UserRole.LECTURER,
      externalLmsId: 'ui-lec-001',
    });
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('POST /api/auth/login validates input and authenticates valid credentials', async () => {
    const badRes = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'not-an-email', password: '123' });
    expect(badRes.status).toBe(400);
    expect(badRes.body.code).toBe('VALIDATION_ERROR');

    const hash = await bcrypt.hash('DemoPass123!', 4);
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'stu-ade',
      email: 'student.ade@dlc.ui.edu.ng',
      fullName: 'Adebayo Ogunleye',
      role: UserRole.STUDENT,
      externalLmsId: 'ui-stu-201',
      passwordHash: hash,
    });
    mockLmsProvider.getAuthorizedCourses.mockResolvedValue([
      {
        id: 'course-csc201',
        externalLmsId: 'ui-csc201',
        code: 'CSC201',
        title: 'Data Structures',
        department: 'Computer Science',
        level: '200L',
        vocabulary: ['Recursion'],
        enrollmentRole: UserRole.STUDENT,
      },
    ]);

    const okRes = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'student.ade@dlc.ui.edu.ng', password: 'DemoPass123!' });
    expect(okRes.status).toBe(200);
    expect(okRes.body.accessToken).toBeTruthy();
    expect(okRes.body.courses).toHaveLength(1);
  });

  it('rejects unauthenticated requests with consistent 401 envelope', async () => {
    const res = await request(app.getHttpServer()).get('/api/lectures');
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('MISSING_AUTH_TOKEN');
  });

  it('blocks unauthorized student from asking questions on restricted course lecture', async () => {
    mockPrisma.lecture.findUnique.mockResolvedValue({
      id: 'lec-mat',
      courseId: 'course-mat202',
      title: 'Linear Algebra Week 1',
    });
    mockLmsProvider.isUserAuthorizedForCourse.mockResolvedValue(false);

    const res = await request(app.getHttpServer())
      .post('/api/lectures/lec-mat/ask')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ question: 'What is an eigenvalue?' });

    expect(res.status).toBe(403);
    expect(res.body.code).toBe('COURSE_ACCESS_DENIED');
    expect(mockAiClient.askRag).not.toHaveBeenCalled();
  });

  it('returns grounded answer with timestamp citations for enrolled student', async () => {
    mockPrisma.lecture.findUnique.mockResolvedValue({
      id: 'lec-csc',
      courseId: 'course-csc201',
      title: 'CSC201 Week 1: Recursion',
    });
    mockLmsProvider.isUserAuthorizedForCourse.mockResolvedValue(true);
    mockAiClient.generateEmbeddings.mockResolvedValue({
      embeddings: [[0.1, 0.2]],
      dimensions: 768,
      provider: 'mock',
      model: 'mock-embed',
      usage: {
        provider: 'mock',
        model: 'mock-embed',
        model_version: null,
        operation_type: 'embedding.generate',
        input_tokens: 5,
        output_tokens: null,
        audio_duration_seconds: null,
        processing_duration_ms: 2,
        status: 'SUCCESS',
        estimated_cost_usd: 0,
        was_fallback: false,
        failure_reason: null,
      },
    });
    mockPrisma.$queryRaw.mockResolvedValue([
      {
        id: 'emb-1',
        lecture_id: 'lec-csc',
        lecture_title: 'CSC201 Week 1: Recursion',
        course_id: 'course-csc201',
        segment_id: 'seg-1',
        source_type: 'TRANSCRIPT_SEGMENT',
        content: 'Recursion is a technique where a function calls itself until reaching a base case.',
        topic: 'Introduction to Recursion',
        start_seconds: 1240,
        end_seconds: 1260,
        similarity: 0.92,
      },
    ]);
    mockAiClient.askRag.mockResolvedValue({
      answer: 'Recursion is a technique where a function calls itself until reaching a base case.',
      general_explanation: null,
      sources: [
        {
          lecture_id: 'lec-csc',
          lecture_title: 'CSC201 Week 1: Recursion',
          segment_id: 'seg-1',
          timestamp: 1240,
          topic: 'Introduction to Recursion',
        },
      ],
      grounded: true,
      insufficient_context: false,
      provider: 'mock',
      model: 'mock-llm',
      usage: null,
    });
    mockPrisma.aiConversation.create.mockResolvedValue({ id: 'convo-1' });
    mockPrisma.aiMessage.create.mockResolvedValue({});

    const res = await request(app.getHttpServer())
      .post('/api/lectures/lec-csc/ask')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ question: 'What did the lecturer say about recursion?' });

    expect(res.status).toBe(200);
    expect(res.body.grounded).toBe(true);
    expect(res.body.sources[0]).toMatchObject({
      lectureId: 'lec-csc',
      timestamp: 1240,
      topic: 'Introduction to Recursion',
    });
  });

  it('allows authorized lecturer to register, upload, and queue lecture processing', async () => {
    mockLmsProvider.canManageCourseLectures.mockResolvedValue(true);
    mockPrisma.course.findUnique.mockResolvedValue({ id: 'course-csc201', code: 'CSC201' });
    mockPrisma.lecture.create.mockResolvedValue({
      id: 'lec-new',
      courseId: 'course-csc201',
      title: 'Week 2: Trees',
      status: LectureStatus.REGISTERED,
    });

    const createRes = await request(app.getHttpServer())
      .post('/api/lectures')
      .set('Authorization', `Bearer ${lecturerToken}`)
      .send({ courseId: 'course-csc201', title: 'Week 2: Trees' });
    expect(createRes.status).toBe(201);

    mockPrisma.lecture.findUnique.mockResolvedValue({
      id: 'lec-new',
      courseId: 'course-csc201',
      status: LectureStatus.UPLOADED,
    });
    mockQueueService.enqueueLectureProcessing.mockResolvedValue({
      job: { id: 'job-1', status: 'QUEUED', progress: 0 },
      reused: false,
      message: 'Lecture processing job queued.',
    });

    const procRes = await request(app.getHttpServer())
      .post('/api/lectures/lec-new/process')
      .set('Authorization', `Bearer ${lecturerToken}`)
      .send({});
    expect(procRes.status).toBe(202);
    expect(procRes.body.job.status).toBe('QUEUED');
  });
});
