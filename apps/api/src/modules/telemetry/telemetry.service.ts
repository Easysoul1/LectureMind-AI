import { Injectable, Logger } from '@nestjs/common';
import { ResourceStatus } from '@prisma/client';
import { AiUsageRecord } from '../../common/ai-client/ai-service.types';
import { PrismaService } from '../../common/prisma/prisma.service';

@Injectable()
export class TelemetryService {
  private readonly logger = new Logger(TelemetryService.name);

  constructor(private readonly prisma: PrismaService) {}

  async recordUsage(lectureId: string | null, usage: AiUsageRecord): Promise<void> {
    try {
      await this.prisma.$transaction(async (tx) => {
        const run = await tx.modelRun.create({
          data: {
            lectureId,
            operationType: usage.operation_type,
            provider: usage.provider,
            model: usage.model,
            modelVersion: usage.model_version,
            wasFallback: usage.was_fallback,
            status: usage.status === 'SUCCESS' ? ResourceStatus.COMPLETED : ResourceStatus.FAILED,
            failureReason: usage.failure_reason,
          },
        });

        await tx.providerUsage.create({
          data: {
            modelRunId: run.id,
            provider: usage.provider,
            model: usage.model,
            modelVersion: usage.model_version,
            operationType: usage.operation_type,
            inputTokens: usage.input_tokens,
            outputTokens: usage.output_tokens,
            audioDurationSeconds: usage.audio_duration_seconds,
            processingDurationMs: usage.processing_duration_ms,
            status: usage.status,
            estimatedCostUsd: usage.estimated_cost_usd,
            failureReason: usage.failure_reason,
          },
        });
      });
    } catch (err) {
      this.logger.warn(
        `Unable to record telemetry for ${usage.operation_type}: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  async recordFailure(params: {
    lectureId: string | null;
    provider: string;
    model: string;
    operationType: string;
    processingDurationMs: number;
    failureReason: string;
  }): Promise<void> {
    await this.recordUsage(params.lectureId, {
      provider: params.provider,
      model: params.model,
      model_version: null,
      operation_type: params.operationType,
      input_tokens: null,
      output_tokens: null,
      audio_duration_seconds: null,
      processing_duration_ms: params.processingDurationMs,
      status: 'FAILED',
      estimated_cost_usd: null,
      was_fallback: false,
      failure_reason: params.failureReason,
    });
  }

  async getUsageSummary() {
    const records = await this.prisma.providerUsage.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    const totals = records.reduce(
      (acc, r) => {
        acc.totalRequests += 1;
        if (r.status === 'SUCCESS') acc.succeeded += 1;
        else acc.failed += 1;
        if (typeof r.inputTokens === 'number') acc.inputTokens += r.inputTokens;
        if (typeof r.outputTokens === 'number') acc.outputTokens += r.outputTokens;
        if (typeof r.audioDurationSeconds === 'number') {
          acc.audioDurationSeconds += r.audioDurationSeconds;
        }
        return acc;
      },
      {
        totalRequests: 0,
        succeeded: 0,
        failed: 0,
        inputTokens: 0,
        outputTokens: 0,
        audioDurationSeconds: 0,
      },
    );

    return { totals, recent: records };
  }
}
