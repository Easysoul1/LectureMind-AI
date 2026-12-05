import { BadRequestException, ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, QuizQuestionType, TranscriptType } from '@prisma/client';
import { AiServiceClient } from '../../common/ai-client/ai-service.client';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AuthenticatedUser } from '../auth/auth.types';
import { ILmsProvider, LMS_PROVIDER } from '../lms/lms.interface';
import { TelemetryService } from '../telemetry/telemetry.service';

@Injectable()
export class AssessmentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly aiClient: AiServiceClient,
    private readonly telemetry: TelemetryService,
    @Inject(LMS_PROVIDER) private readonly lmsProvider: ILmsProvider,
  ) {}

  private async getAuthorizedLecture(user: AuthenticatedUser, lectureId: string) {
    const lecture = await this.prisma.lecture.findUnique({
      where: { id: lectureId },
      include: { course: true },
    });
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
        message: 'You are not authorized to access revision resources for this lecture.',
      });
    }
    return lecture;
  }

  private async loadTranscriptSegments(lectureId: string) {
    const transcript =
      (await this.prisma.transcript.findFirst({
        where: { lectureId, type: TranscriptType.CLEAN_ACADEMIC },
        include: { segments: { orderBy: { segmentIndex: 'asc' } } },
        orderBy: { version: 'desc' },
      })) ??
      (await this.prisma.transcript.findFirst({
        where: { lectureId, type: TranscriptType.ORIGINAL },
        include: { segments: { orderBy: { segmentIndex: 'asc' } } },
        orderBy: { version: 'desc' },
      }));

    if (!transcript || transcript.segments.length === 0) {
      throw new BadRequestException({
        code: 'TRANSCRIPT_NOT_READY',
        message: 'Lecture transcript is not available yet. Complete lecture processing first.',
      });
    }

    return transcript.segments.map((s) => ({
      segment_index: s.segmentIndex,
      start_seconds: s.startSeconds,
      end_seconds: s.endSeconds,
      text: s.text,
      speaker_label: s.speakerLabel,
      confidence: s.confidence,
      is_uncertain: s.isUncertain,
      uncertainty_reason: s.uncertaintyReason,
    }));
  }

  async generateQuiz(user: AuthenticatedUser, lectureId: string, count = 6) {
    const lecture = await this.getAuthorizedLecture(user, lectureId);
    const segments = await this.loadTranscriptSegments(lectureId);

    const quizRes = await this.aiClient.generateQuiz({
      lecture_id: lecture.id,
      lecture_title: lecture.title,
      course_code: lecture.course.code,
      segments,
      count,
    });
    await this.telemetry.recordUsage(lecture.id, quizRes.usage);

    const createdQuestions = await this.prisma.$transaction(async (tx) => {
      await tx.quizQuestion.deleteMany({ where: { lectureId: lecture.id } });
      await tx.quizQuestion.createMany({
        data: quizRes.questions.map((q) => ({
          lectureId: lecture.id,
          questionType: q.question_type as QuizQuestionType,
          question: q.question,
          optionsJson: q.options as Prisma.InputJsonValue,
          correctAnswer: q.correct_answer,
          explanation: q.explanation,
          topic: q.topic ?? null,
          sourceTimestamp: q.source_timestamp ?? null,
          provider: quizRes.provider,
          model: quizRes.model,
        })),
      });
      return tx.quizQuestion.findMany({
        where: { lectureId: lecture.id },
        orderBy: { createdAt: 'asc' },
      });
    });

    return {
      lectureId: lecture.id,
      provider: quizRes.provider,
      model: quizRes.model,
      questions: createdQuestions,
    };
  }

  async getQuiz(user: AuthenticatedUser, lectureId: string) {
    await this.getAuthorizedLecture(user, lectureId);
    const questions = await this.prisma.quizQuestion.findMany({
      where: { lectureId },
      orderBy: { createdAt: 'asc' },
    });
    return { lectureId, questions };
  }

  async evaluateAnswer(
    user: AuthenticatedUser,
    lectureId: string,
    questionId: string,
    studentAnswer: string,
  ) {
    await this.getAuthorizedLecture(user, lectureId);
    const question = await this.prisma.quizQuestion.findFirst({
      where: { id: questionId, lectureId },
    });
    if (!question) {
      throw new NotFoundException({ code: 'QUIZ_QUESTION_NOT_FOUND', message: 'Quiz question not found.' });
    }

    const evaluation = await this.aiClient.evaluateAnswer({
      question: question.question,
      question_type: question.questionType,
      correct_answer: question.correctAnswer,
      student_answer: studentAnswer,
      topic: question.topic,
      lecture_context: question.explanation,
    });
    await this.telemetry.recordUsage(lectureId, evaluation.usage);

    return {
      questionId: question.id,
      isCorrect: evaluation.is_correct,
      score: evaluation.score,
      feedback: evaluation.feedback,
      expectedAnswer: question.correctAnswer,
      revisionTopics: evaluation.revision_topics,
      sourceTimestamp: question.sourceTimestamp,
    };
  }

  async generateFlashcards(user: AuthenticatedUser, lectureId: string, count = 6) {
    const lecture = await this.getAuthorizedLecture(user, lectureId);
    const segments = await this.loadTranscriptSegments(lectureId);

    const res = await this.aiClient.generateFlashcards({
      lecture_id: lecture.id,
      lecture_title: lecture.title,
      segments,
      count,
    });
    await this.telemetry.recordUsage(lecture.id, res.usage);

    const created = await this.prisma.$transaction(async (tx) => {
      await tx.flashcard.deleteMany({ where: { lectureId: lecture.id } });
      await tx.flashcard.createMany({
        data: res.flashcards.map((f) => ({
          lectureId: lecture.id,
          front: f.front,
          back: f.back,
          topic: f.topic ?? null,
          sourceTimestamp: f.source_timestamp ?? null,
          provider: res.provider,
          model: res.model,
        })),
      });
      return tx.flashcard.findMany({
        where: { lectureId: lecture.id },
        orderBy: { createdAt: 'asc' },
      });
    });

    return { lectureId: lecture.id, provider: res.provider, model: res.model, flashcards: created };
  }

  async getFlashcards(user: AuthenticatedUser, lectureId: string) {
    await this.getAuthorizedLecture(user, lectureId);
    const flashcards = await this.prisma.flashcard.findMany({
      where: { lectureId },
      orderBy: { createdAt: 'asc' },
    });
    return { lectureId, flashcards };
  }
}
