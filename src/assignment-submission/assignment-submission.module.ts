import { Module } from '@nestjs/common';
import { AssignmentSubmissionService } from './assignment-submission.service';
import { AssignmentSubmissionController } from './assignment-submission.controller';
import { PrismaService } from 'src/prisma/prisma.service';
import { UploadModule } from 'src/upload/upload.module';

@Module({
  imports: [UploadModule],
  controllers: [AssignmentSubmissionController],
  providers: [AssignmentSubmissionService, PrismaService],
})
export class AssignmentSubmissionModule {}
