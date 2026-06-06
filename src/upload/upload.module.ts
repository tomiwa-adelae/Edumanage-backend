import { Module } from '@nestjs/common';
import { UploadController } from './upload.controller';
import { UploadService } from './upload.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { StudentModule } from 'src/student/student.module';
import { StudentService } from 'src/student/student.service';
import { AuthModule } from 'src/auth/auth.module';

@Module({
  imports: [StudentModule, AuthModule], // <- provide StudentService (and its dependencies) to this module
  controllers: [UploadController],
  providers: [UploadService, PrismaService, StudentService],
  exports: [UploadService],
})
export class UploadModule {}
