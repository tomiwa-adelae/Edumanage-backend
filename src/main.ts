import cookieParser from 'cookie-parser';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import path, { join } from 'path';
import { NestExpressApplication } from '@nestjs/platform-express'; // ✅ import this
import { generateStaffTemplate } from './scripts/generate-staff-template';
import { generateClassTemplate } from './scripts/generate-class-template';
import { generateSubjectTemplate } from './scripts/generate-subject-template';
import { json, urlencoded } from 'express';
import { generateStudentTemplate } from './scripts/generate-student-template';

async function bootstrap() {
  await generateStaffTemplate();
  await generateClassTemplate();
  await generateSubjectTemplate();
  await generateStudentTemplate();

  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Increase request body size limit
  app.use(json({ limit: '10mb' }));
  app.use(urlencoded({ extended: true, limit: '10mb' }));

  app.enableCors({
    origin: process.env.FRONTEND_URL,
    credentials: true,
  });

  app.use(cookieParser());

  // 👇 Serve files from /public in development
  app.useStaticAssets(join(process.cwd(), 'public'));

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
