import { ForbiddenException } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { AiServiceClient } from '../../common/ai-client/ai-service.client';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AuthenticatedUser } from '../auth/auth.types';
import { ILmsProvider } from '../lms/lms.interface';
import { TelemetryService } from '../telemetry/telemetry.service';
import { RagService } from './rag.service';

describe('RagService (Unit)', () => {
  const studentAde: AuthenticatedUser = {
    id: 'user-ade',
    email: 'student.ade@dlc.ui.edu.ng',
    fullName: 'Adebayo',
    role: UserRole.STUDENT,
    externalLmsId: 'lms-ade',
  };

  it('blocks RAG retrieval when student is not enrolled in lecture course', async () => {
    const prisma = {
      lecture: { findUnique: jest.fn().mockResolvedValue({ id: 'lec-mat', courseId: 'course-mat202', title: 'Eigenvalues' }) },
      $queryRaw: jest.fn(),
    };
    const aiClient = { generateEmbeddings: jest.fn(), askRag: jest.fn() };
    const telemetry = { recordUsage: jest.fn() };
    const lmsProvider: jest.Mocked<ILmsProvider> = {
      getAuthorizedCourses: jest.fn(),
      isUserAuthorizedForCourse: jest.fn().mockResolvedValue(false),
      canManageCourseLectures: jest.fn(),
      getCourseVocabulary: jest.fn(),
    };

    const service = new RagService(
      prisma as unknown as PrismaService,
      aiClient as unknown as AiServiceClient,
      telemetry as unknown as TelemetryService,
      lmsProvider,
    );

    await expect(service.askAboutLecture(studentAde, 'lec-mat', 'What is an eigenvalue?')).rejects.toThrow(
      ForbiddenException,
    );
    // Crucial security invariant: embedding and vector search NEVER run if course auth fails!
    expect(aiClient.generateEmbeddings).not.toHaveBeenCalled();
    expect(prisma.$queryRaw).not.toHaveBeenCalled();
  });

  it('enforces private conversation isolation scoped to authenticated userId', async () => {
    const prisma = {
      lecture: { findUnique: jest.fn().mockResolvedValue({ id: 'lec-1', courseId: 'course-csc201' }) },
      aiConversation: { findMany: jest.fn().mockResolvedValue([]) },
    };
    const lmsProvider: jest.Mocked<ILmsProvider> = {
      getAuthorizedCourses: jest.fn(),
      isUserAuthorizedForCourse: jest.fn().mockResolvedValue(true),
      canManageCourseLectures: jest.fn(),
      getCourseVocabulary: jest.fn(),
    };

    const service = new RagService(
      prisma as unknown as PrismaService,
      {} as AiServiceClient,
      {} as TelemetryService,
      lmsProvider,
    );

    await service.getPrivateLectureConversations(studentAde, 'lec-1');
    expect(prisma.aiConversation.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: 'user-ade', lectureId: 'lec-1' },
      }),
    );
  });
});
