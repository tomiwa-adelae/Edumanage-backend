// src/upload/upload.controller.ts
import {
  Controller,
  Post,
  Param,
  UploadedFile,
  UseInterceptors,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { UploadService } from './upload.service';

@Controller('upload')
export class UploadController {
  constructor(private readonly uploadService: UploadService) {}

  @Post('profile/:userId')
  @UseInterceptors(FileInterceptor('file'))
  async uploadProfilePicture(
    @UploadedFile() file: Express.Multer.File,
    @Param('userId') userId: string,
  ) {
    if (!file) throw new BadRequestException('No file uploaded');
    return this.uploadService.uploadProfilePicture(userId, file);
  }

  // 🏫 New route for school logo upload
  @Post('logo/:schoolId')
  @UseInterceptors(FileInterceptor('file'))
  async uploadSchoolLogo(
    @UploadedFile() file: Express.Multer.File,
    @Param('schoolId') schoolId: string,
  ) {
    if (!file) throw new BadRequestException('No file uploaded');
    return this.uploadService.uploadSchoolLogo(schoolId, file);
  }

  @Post('document/:studentId/:type')
  @UseInterceptors(FileInterceptor('file'))
  async uploadStudentDocument(
    @UploadedFile() file: Express.Multer.File,
    @Param('studentId') studentId: string,
    @Param('type') type: string,
  ) {
    if (!file) throw new BadRequestException('No file uploaded');
    return this.uploadService.uploadStudentDocument(studentId, type, file);
  }

  @Post('assignment/:teacherId')
  @UseInterceptors(FileInterceptor('file'))
  async uploadAssignmentDocument(
    @UploadedFile() file: Express.Multer.File,
    @Param('teacherId') teacherId: string,
  ) {
    if (!file) throw new BadRequestException('No file uploaded');
    return this.uploadService.uploadAssignmentDocument(teacherId, file);
  }
}
