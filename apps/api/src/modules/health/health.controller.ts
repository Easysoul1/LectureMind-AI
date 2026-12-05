import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AiServiceClient } from '../../common/ai-client/ai-service.client';
import { AppConfigService } from '../../common/config/app-config.service';
import { PrismaService } from '../../common/prisma/prisma.service';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly aiClient: AiServiceClient,
    private readonly config: AppConfigService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Check health of API, PostgreSQL, and AI Processing Service' })
  async check() {
    const [dbOk, aiHealth] = await Promise.all([
      this.prisma.isHealthy(),
      this.aiClient.isHealthy(),
    ]);

    return {
      status: dbOk && aiHealth.healthy ? 'ok' : 'degraded',
      service: 'api',
      appName: this.config.env.APP_NAME,
      institutionName: this.config.env.INSTITUTION_NAME,
      timestamp: new Date().toISOString(),
      dependencies: {
        database: dbOk ? 'up' : 'down',
        aiService: aiHealth.healthy ? 'up' : 'down',
        storageDriver: this.config.env.STORAGE_DRIVER,
      },
      aiProviders: aiHealth.details?.providers ?? null,
    };
  }
}
