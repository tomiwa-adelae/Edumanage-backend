// import { Module } from '@nestjs/common';
// import { AssignmentService } from './assignment.service';
// import { AssignmentController } from './assignment.controller';
// import { PrismaService } from 'src/prisma/prisma.service';
// import { UploadService } from 'src/upload/upload.service';
// import { UploadModule } from 'src/upload/upload.module';

// @Module({
//   imports: [UploadModule],
//   controllers: [AssignmentController],
//   providers: [AssignmentService, PrismaService],
// })
// export class AssignmentModule {}

import { Module } from '@nestjs/common';
import { AssignmentService } from './assignment.service';
import { AssignmentController } from './assignment.controller';
import { PrismaService } from 'src/prisma/prisma.service';
import { UploadModule } from 'src/upload/upload.module';

@Module({
  imports: [UploadModule],
  controllers: [AssignmentController],
  providers: [AssignmentService, PrismaService],
})
export class AssignmentModule {}
