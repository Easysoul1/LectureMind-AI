import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppConfigService } from './common/config/app-config.service';
import { CoreModule } from './common/prisma/prisma.module';
import { AssessmentModule } from './modules/assessment/assessment.module';
import { AuthModule } from './modules/auth/auth.module';
import { CoursesModule } from './modules/courses/courses.module';
import { HealthModule } from './modules/health/health.module';
import { JobsModule } from './modules/jobs/jobs.module';
import { LecturesModule } from './modules/lectures/lectures.module';
import { LmsModule } from './modules/lms/lms.module';
import { RagModule } from './modules/rag/rag.module';
import { TelemetryModule } from './modules/telemetry/telemetry.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['../../.env', '.env'],
    }),
    CoreModule,
    BullModule.forRootAsync({
      inject: [AppConfigService],
      useFactory: (config: AppConfigService) => ({
        connection: {
          host: config.env.REDIS_HOST,
          port: config.env.REDIS_PORT,
          password: config.env.REDIS_PASSWORD || undefined,
          maxRetriesPerRequest: null,
        },
      }),
    }),
    LmsModule,
    AuthModule,
    TelemetryModule,
    JobsModule,
    LecturesModule,
    RagModule,
    AssessmentModule,
    CoursesModule,
    HealthModule,
  ],
})
export class AppModule {}
