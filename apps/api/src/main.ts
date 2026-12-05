import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { AppConfigService } from './common/config/app-config.service';
import { GlobalHttpExceptionFilter } from './common/filters/http-exception.filter';

async function bootstrap(): Promise<void> {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule);
  const config = app.get(AppConfigService);

  app.setGlobalPrefix('api');
  app.useGlobalFilters(new GlobalHttpExceptionFilter());
  app.enableCors({
    origin: config.corsOrigins,
    credentials: true,
  });

  const swaggerConfig = new DocumentBuilder()
    .setTitle(`${config.env.APP_NAME} API`)
    .setDescription(
      `AI-Powered Learning Companion API for ${config.env.INSTITUTION_NAME}. Transforms recorded university lectures into structured, searchable, timestamp-grounded academic resources.`,
    )
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document);

  await app.listen(config.env.API_PORT);
  logger.log(`${config.env.APP_NAME} API running on http://localhost:${config.env.API_PORT}/api`);
  logger.log(`Swagger UI available at http://localhost:${config.env.API_PORT}/api/docs`);
}

bootstrap();
