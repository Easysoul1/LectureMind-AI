import { Injectable, Logger } from '@nestjs/common';
import {
  EmbeddingSourceType,
  JobStatus,
  LectureStatus,
  NoteType,
  Prisma,
  QuizQuestionType,
  ResourceStatus,
  TranscriptType,
} from '@prisma/client';
import { AiServiceClient } from '../../common/ai-client/ai-service.client';
import { AiTranscriptSegment } from '../../common/ai-client/ai-service.types';
import { AppConfigService } from '../../common/config/app-config.service';
import { PrismaService } from '../../common/prisma/prisma.service';
import { StorageService } from '../../common/storage/storage.service';
import { TelemetryService } from '../telemetry/telemetry.service';
import { JobCheckpointData, PipelineStep } from './jobs.constants';

@Injectable()
export class LecturePipelineRunner {
  private readonly logger = new Logger(LecturePipelineRunner.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly aiClient: AiServiceClient,
    private readonly storage: StorageService,
    private readonly telemetry: TelemetryService,
    private readonly config: AppConfigService,
  ) {}

  async execute(lectureJobId: string): Promise<void> {
    const jobRecord = await this.prisma.lectureJob.findUnique({
      where: { id: lectureJobId },
      include: {
        lecture: {
          include: { course: true },
        },
      },
    });

    if (!jobRecord || !jobRecord.lecture) {
      throw new Error(`LectureJob ${lectureJobId} or its associated lecture was not found.`);
    }

    const lecture = jobRecord.lecture;
    if (!lecture.storageKey) {
      throw new Error(`Lecture ${lecture.id} has no uploaded recording to process.`);
    }

    const completedSteps = new Set<PipelineStep>(
      Array.isArray(jobRecord.completedStepsJson)
        ? (jobRecord.completedStepsJson as PipelineStep[])
        : [],
    );
    const checkpoint: JobCheckpointData =
      (jobRecord.checkpointDataJson as JobCheckpointData | null) ?? {};

    await this.prisma.$transaction([
      this.prisma.lectureJob.update({
        where: { id: lectureJobId },
        data: {
          status: JobStatus.PROCESSING,
          startedAt: jobRecord.startedAt ?? new Date(),
          attempts: { increment: 1 },
          errorCode: null,
          errorMessage: null,
          failedAt: null,
        },
      }),
      this.prisma.lecture.update({
        where: { id: lecture.id },
        data: { status: LectureStatus.PROCESSING },
      }),
    ]);

    const vocabulary = Array.isArray(lecture.course.vocabularyJson)
      ? (lecture.course.vocabularyJson as string[])
      : [];

    try {
      // STEP 1-4: Audio Extraction, Preprocessing, and Chunking
      if (!completedSteps.has('audio_prepared') || !checkpoint.audio) {
        await this.updateProgress(lectureJobId, 'audio_extraction', 10, completedSteps, checkpoint);
        const inputPath = this.storage.resolveLocalPath(lecture.storageKey);
        const outputDir = this.storage.getProcessingOutputDir(lecture.id);

        const audioRes = await this.aiClient.prepareAudio({
          lecture_id: lecture.id,
          input_file_path: inputPath,
          output_dir: outputDir,
          chunk_duration_seconds: this.config.env.AUDIO_CHUNK_DURATION_SECONDS,
          chunk_overlap_seconds: this.config.env.AUDIO_CHUNK_OVERLAP_SECONDS,
        });

        checkpoint.audio = {
          processedAudioPath: audioRes.processed_audio_path,
          durationSeconds: audioRes.duration_seconds,
          chunks: audioRes.chunks,
          noisy_sections: audioRes.noisy_sections,
        };
        completedSteps.add('audio_prepared');

        await this.prisma.lecture.update({
          where: { id: lecture.id },
          data: {
            processedAudioPath: audioRes.processed_audio_path,
            durationSeconds: audioRes.duration_seconds,
          },
        });
        await this.updateProgress(lectureJobId, 'audio_prepared', 18, completedSteps, checkpoint);
      }

      // STEP 5-6: Speech Recognition & Overlap-Deduplicated Merging (Immutable Original Transcript)
      if (!completedSteps.has('transcribed') || !checkpoint.originalTranscriptId) {
        await this.updateProgress(lectureJobId, 'transcription', 25, completedSteps, checkpoint);
        const asrRes = await this.aiClient.transcribeChunks({
          lecture_id: lecture.id,
          course_code: lecture.course.code,
          vocabulary,
          chunks: checkpoint.audio.chunks,
          noisy_sections: checkpoint.audio.noisy_sections,
        });

        for (const usage of asrRes.usage_records) {
          await this.telemetry.recordUsage(lecture.id, usage);
        }

        const existingCount = await this.prisma.transcript.count({
          where: { lectureId: lecture.id, type: TranscriptType.ORIGINAL },
        });
        const nextVersion = existingCount + 1;

        const savedOriginal = await this.prisma.$transaction(async (tx) => {
          const transcript = await tx.transcript.create({
            data: {
              lectureId: lecture.id,
              type: TranscriptType.ORIGINAL,
              version: nextVersion,
              fullText: asrRes.full_text,
              provider: asrRes.provider,
              model: asrRes.model,
              processingVersion: asrRes.processing_version,
              status: ResourceStatus.COMPLETED,
            },
          });

          if (asrRes.segments.length > 0) {
            await tx.transcriptSegment.createMany({
              data: asrRes.segments.map((seg) => ({
                transcriptId: transcript.id,
                segmentIndex: seg.segment_index,
                chunkIndex: seg.chunk_index ?? null,
                startSeconds: seg.start_seconds,
                endSeconds: seg.end_seconds,
                text: seg.text,
                speakerLabel: seg.speaker_label ?? null,
                confidence: seg.confidence ?? null,
                isUncertain: seg.is_uncertain,
                uncertaintyReason: seg.uncertainty_reason ?? null,
              })),
            });
          }
          return transcript;
        });

        checkpoint.originalTranscriptId = savedOriginal.id;
        completedSteps.add('transcribed');
        await this.updateProgress(lectureJobId, 'transcribed', 38, completedSteps, checkpoint);
      }

      // Load original segments for downstream steps
      const originalSegments = await this.prisma.transcriptSegment.findMany({
        where: { transcriptId: checkpoint.originalTranscriptId },
        orderBy: { segmentIndex: 'asc' },
      });

      const asrSegmentsPayload: AiTranscriptSegment[] = originalSegments.map((s) => ({
        segment_index: s.segmentIndex,
        chunk_index: s.chunkIndex,
        start_seconds: s.startSeconds,
        end_seconds: s.endSeconds,
        text: s.text,
        speaker_label: s.speakerLabel,
        confidence: s.confidence,
        is_uncertain: s.isUncertain,
        uncertainty_reason: s.uncertaintyReason,
      }));

      // STEP 7: Nigerian Speech Intelligence — Separate Clean Academic Transcript
      if (!completedSteps.has('normalized') || !checkpoint.cleanTranscriptId) {
        await this.updateProgress(lectureJobId, 'transcript_normalization', 45, completedSteps, checkpoint);
        const normRes = await this.aiClient.normalizeTranscript({
          lecture_id: lecture.id,
          course_code: lecture.course.code,
          course_title: lecture.course.title,
          vocabulary,
          segments: asrSegmentsPayload,
        });
        await this.telemetry.recordUsage(lecture.id, normRes.usage);

        const existingCleanCount = await this.prisma.transcript.count({
          where: { lectureId: lecture.id, type: TranscriptType.CLEAN_ACADEMIC },
        });
        const nextVersion = existingCleanCount + 1;

        const opsBySegment = new Map<number, unknown[]>();
        for (const op of normRes.operations) {
          const list = opsBySegment.get(op.segment_index) ?? [];
          list.push(op);
          opsBySegment.set(op.segment_index, list);
        }

        const savedClean = await this.prisma.$transaction(async (tx) => {
          const transcript = await tx.transcript.create({
            data: {
              lectureId: lecture.id,
              type: TranscriptType.CLEAN_ACADEMIC,
              version: nextVersion,
              fullText: normRes.clean_full_text,
              provider: normRes.provider,
              model: normRes.model,
              processingVersion: normRes.processing_version,
              status: ResourceStatus.COMPLETED,
              metadataJson: {
                uncertainSegmentIndices: normRes.uncertain_segment_indices,
                normalizationOperationsCount: normRes.operations.length,
              } as Prisma.InputJsonValue,
            },
          });

          if (normRes.segments.length > 0) {
            await tx.transcriptSegment.createMany({
              data: normRes.segments.map((seg) => ({
                transcriptId: transcript.id,
                segmentIndex: seg.segment_index,
                startSeconds: seg.start_seconds,
                endSeconds: seg.end_seconds,
                text: seg.clean_text,
                speakerLabel: seg.speaker_label ?? null,
                confidence: seg.confidence ?? null,
                isUncertain: seg.is_uncertain,
                uncertaintyReason: seg.uncertainty_reason ?? null,
                normalizationNotes: (opsBySegment.get(seg.segment_index) ??
                  null) as Prisma.InputJsonValue,
              })),
            });
          }
          return transcript;
        });

        checkpoint.cleanTranscriptId = savedClean.id;
        completedSteps.add('normalized');
        await this.updateProgress(lectureJobId, 'normalized', 54, completedSteps, checkpoint);
      }

      // Load clean segments for intelligence & embeddings
      const cleanSegments = await this.prisma.transcriptSegment.findMany({
        where: { transcriptId: checkpoint.cleanTranscriptId },
        orderBy: { segmentIndex: 'asc' },
      });

      const cleanSegmentsPayload: AiTranscriptSegment[] = cleanSegments.map((s) => ({
        segment_index: s.segmentIndex,
        start_seconds: s.startSeconds,
        end_seconds: s.endSeconds,
        text: s.text,
        speaker_label: s.speakerLabel,
        confidence: s.confidence,
        is_uncertain: s.isUncertain,
        uncertainty_reason: s.uncertaintyReason,
      }));

      // STEP 8-11: Topics, Detailed Notes, Independent Concise Summary, Announcements & Assignments
      if (!completedSteps.has('intelligence_generated')) {
        await this.updateProgress(lectureJobId, 'notes_and_summary', 65, completedSteps, checkpoint);
        const intel = await this.aiClient.generateLectureIntelligence({
          lecture_id: lecture.id,
          course_code: lecture.course.code,
          course_title: lecture.course.title,
          lecture_title: lecture.title,
          segments: cleanSegmentsPayload,
        });

        for (const usage of intel.usage_records) {
          await this.telemetry.recordUsage(lecture.id, usage);
        }

        const existingNotesCount = await this.prisma.lectureNote.count({
          where: { lectureId: lecture.id, noteType: NoteType.DETAILED },
        });
        const nextNoteVersion = existingNotesCount + 1;

        await this.prisma.$transaction(async (tx) => {
          await tx.lectureNote.create({
            data: {
              lectureId: lecture.id,
              noteType: NoteType.DETAILED,
              version: nextNoteVersion,
              contentJson: intel.detailed_notes as Prisma.InputJsonValue,
              provider: intel.provider,
              model: intel.model,
              processingVersion: intel.processing_version,
              status: ResourceStatus.COMPLETED,
            },
          });

          await tx.lectureNote.create({
            data: {
              lectureId: lecture.id,
              noteType: NoteType.SUMMARY,
              version: nextNoteVersion,
              contentJson: intel.concise_summary as Prisma.InputJsonValue,
              provider: intel.provider,
              model: intel.model,
              processingVersion: intel.processing_version,
              status: ResourceStatus.COMPLETED,
            },
          });

          await tx.lectureTopic.deleteMany({ where: { lectureId: lecture.id } });
          if (intel.extraction.topics.length > 0) {
            await tx.lectureTopic.createMany({
              data: intel.extraction.topics.map((topic) => ({
                lectureId: lecture.id,
                orderIndex: topic.order_index,
                title: topic.title,
                description: topic.description,
                startSeconds: topic.start_seconds,
                endSeconds: topic.end_seconds,
                provider: intel.provider,
                model: intel.model,
                processingVersion: intel.processing_version,
              })),
            });
          }

          await tx.lectureAnnouncement.deleteMany({ where: { lectureId: lecture.id } });
          if (intel.extraction.announcements.length > 0) {
            await tx.lectureAnnouncement.createMany({
              data: intel.extraction.announcements.map((a) => ({
                lectureId: lecture.id,
                content: a.content,
                verbatimExcerpt: a.verbatim_excerpt ?? null,
                sourceTimestamp: a.timestamp_seconds ?? null,
                provider: intel.provider,
                model: intel.model,
                processingVersion: intel.processing_version,
              })),
            });
          }

          await tx.lectureAssignment.deleteMany({ where: { lectureId: lecture.id } });
          if (intel.extraction.assignments.length > 0) {
            await tx.lectureAssignment.createMany({
              data: intel.extraction.assignments.map((a) => ({
                lectureId: lecture.id,
                title: a.title,
                instructions: a.instructions,
                dueDateStated: a.due_date_stated ?? null,
                sourceTimestamp: a.timestamp_seconds ?? null,
                provider: intel.provider,
                model: intel.model,
                processingVersion: intel.processing_version,
              })),
            });
          }
        });

        completedSteps.add('intelligence_generated');
        await this.updateProgress(lectureJobId, 'intelligence_generated', 76, completedSteps, checkpoint);
      }

      // STEP 12-13: Semantic Embeddings & pgvector Storage
      if (!completedSteps.has('embedded')) {
        await this.updateProgress(lectureJobId, 'embedding_generation', 84, completedSteps, checkpoint);
        const topics = await this.prisma.lectureTopic.findMany({
          where: { lectureId: lecture.id },
          orderBy: { orderIndex: 'asc' },
        });

        const textsToEmbed = cleanSegments.map((seg) => seg.text);
        if (textsToEmbed.length > 0) {
          const embedRes = await this.aiClient.generateEmbeddings(textsToEmbed);
          await this.telemetry.recordUsage(lecture.id, embedRes.usage);

          await this.prisma.$transaction(async (tx) => {
            await tx.lectureEmbedding.deleteMany({ where: { lectureId: lecture.id } });

            for (let i = 0; i < cleanSegments.length; i++) {
              const seg = cleanSegments[i];
              const vector = embedRes.embeddings[i];
              if (!vector) continue;

              const matchedTopic = topics.find(
                (t) => seg.startSeconds >= t.startSeconds && seg.startSeconds <= t.endSeconds,
              );
              const created = await tx.lectureEmbedding.create({
                data: {
                  lectureId: lecture.id,
                  courseId: lecture.courseId,
                  segmentId: seg.id,
                  sourceType: EmbeddingSourceType.TRANSCRIPT_SEGMENT,
                  content: seg.text,
                  topic: matchedTopic?.title ?? null,
                  startSeconds: seg.startSeconds,
                  endSeconds: seg.endSeconds,
                  provider: embedRes.provider,
                  model: embedRes.model,
                },
              });

              // Parameterized pgvector update (Prisma does not natively type vector writes)
              const vectorLiteral = `[${vector.join(',')}]`;
              await tx.$executeRaw`
                UPDATE lecture_embeddings
                SET embedding = ${vectorLiteral}::vector
                WHERE id = ${created.id}
              `;
            }
          });
        }

        completedSteps.add('embedded');
        await this.updateProgress(lectureJobId, 'embedded', 92, completedSteps, checkpoint);
      }

      // STEP 15: Initial Grounded Revision Resources (Quiz + Flashcards)
      if (!completedSteps.has('revision_generated')) {
        await this.updateProgress(lectureJobId, 'revision_generation', 95, completedSteps, checkpoint);
        const [quizRes, flashRes] = await Promise.all([
          this.aiClient.generateQuiz({
            lecture_id: lecture.id,
            lecture_title: lecture.title,
            course_code: lecture.course.code,
            segments: cleanSegmentsPayload,
            count: 6,
          }),
          this.aiClient.generateFlashcards({
            lecture_id: lecture.id,
            lecture_title: lecture.title,
            segments: cleanSegmentsPayload,
            count: 6,
          }),
        ]);

        await this.telemetry.recordUsage(lecture.id, quizRes.usage);
        await this.telemetry.recordUsage(lecture.id, flashRes.usage);

        await this.prisma.$transaction(async (tx) => {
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

          await tx.flashcard.deleteMany({ where: { lectureId: lecture.id } });
          await tx.flashcard.createMany({
            data: flashRes.flashcards.map((f) => ({
              lectureId: lecture.id,
              front: f.front,
              back: f.back,
              topic: f.topic ?? null,
              sourceTimestamp: f.source_timestamp ?? null,
              provider: flashRes.provider,
              model: flashRes.model,
            })),
          });
        });

        completedSteps.add('revision_generated');
      }

      // STEP 16: Completion
      await this.prisma.$transaction([
        this.prisma.lectureJob.update({
          where: { id: lectureJobId },
          data: {
            status: JobStatus.COMPLETED,
            currentStep: 'completed',
            progress: 100,
            completedStepsJson: Array.from(completedSteps) as Prisma.InputJsonValue,
            checkpointDataJson: checkpoint as unknown as Prisma.InputJsonValue,
            completedAt: new Date(),
            errorCode: null,
            errorMessage: null,
          },
        }),
        this.prisma.lecture.update({
          where: { id: lecture.id },
          data: { status: LectureStatus.COMPLETED },
        }),
      ]);
      this.logger.log(`Lecture ${lecture.id} processing completed (job ${lectureJobId}).`);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      const errorCode =
        typeof err === 'object' && err !== null && 'response' in err
          ? (((err as { response?: { code?: string } }).response?.code) ?? 'PIPELINE_ERROR')
          : 'PIPELINE_ERROR';

      // Preserve all previously committed artifacts and checkpoint state on failure!
      await this.prisma.$transaction([
        this.prisma.lectureJob.update({
          where: { id: lectureJobId },
          data: {
            status: JobStatus.FAILED,
            completedStepsJson: Array.from(completedSteps) as Prisma.InputJsonValue,
            checkpointDataJson: checkpoint as unknown as Prisma.InputJsonValue,
            errorCode,
            errorMessage: errorMessage.slice(0, 1000),
            failedAt: new Date(),
          },
        }),
        this.prisma.lecture.update({
          where: { id: lecture.id },
          data: { status: LectureStatus.FAILED },
        }),
      ]);

      await this.telemetry.recordFailure({
        lectureId: lecture.id,
        provider: this.config.env.LLM_PROVIDER,
        model: this.config.env.LLM_MODEL,
        operationType: 'lecture.pipeline',
        processingDurationMs: 0,
        failureReason: errorMessage.slice(0, 500),
      });

      this.logger.error(`Lecture ${lecture.id} failed at job ${lectureJobId}: ${errorMessage}`);
      throw err;
    }
  }

  private async updateProgress(
    lectureJobId: string,
    currentStep: string,
    progress: number,
    completedSteps: Set<PipelineStep>,
    checkpoint: JobCheckpointData,
  ): Promise<void> {
    await this.prisma.lectureJob.update({
      where: { id: lectureJobId },
      data: {
        currentStep,
        progress,
        completedStepsJson: Array.from(completedSteps) as Prisma.InputJsonValue,
        checkpointDataJson: checkpoint as unknown as Prisma.InputJsonValue,
      },
    });
  }
}
