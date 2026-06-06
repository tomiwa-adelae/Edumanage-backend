import {
  Controller,
  Post,
  Body,
  UploadedFiles,
  UseInterceptors,
  Get,
  Param,
  UseGuards,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { AssignmentService } from './assignment.service';
import { CreateAssignmentDto } from './dto/create-assignment.dto';
import { UploadService } from 'src/upload/upload.service';
import { Roles } from 'src/common/decorators/roles.decorator';
import { Role } from 'src/common/enums/role.enum';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { RolesGuard } from 'src/common/guards/roles.guard';

@Controller('assignments')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AssignmentController {
  constructor(
    private readonly assignmentService: AssignmentService,
    private readonly uploadService: UploadService,
  ) {}

  @Post('/:schoolId')
  @Roles(Role.TEACHER)
  @UseInterceptors(FilesInterceptor('attachments'))
  async create(
    @UploadedFiles() files: Express.Multer.File[],
    @Body() body: any,
  ) {
    // ✅ Upload each file to Cloudflare R2 using your existing logic
    const uploadedAttachments = await Promise.all(
      files.map(async (file) => {
        const uploadResult = await this.uploadService.uploadAssignmentDocument(
          body.teacherId,
          file,
        );

        return {
          fileName: file.originalname,
          fileUrl: uploadResult.url,
          fileType: file.mimetype,
          fileSize: file.size,
        };
      }),
    );

    const dto: CreateAssignmentDto = {
      ...body,
      attachments: uploadedAttachments,
    };

    return this.assignmentService.create(dto);
  }

  @Get('/:teacherId/:schoolId/all-assignment-documents')
  @Roles(Role.TEACHER)
  async getAllTeacherAssignmentDocuments(
    @Param('schoolId') schoolId: string,
    @Param('teacherId') teacherId: string,
  ) {
    return this.assignmentService.getAllTeacherAssignmentDocuments(
      teacherId,
      schoolId,
    );
  }

  @Get('/:teacherId/:schoolId/assignments')
  @Roles(Role.TEACHER)
  async getTeacherAssignments(
    @Param('schoolId') schoolId: string,
    @Param('teacherId') teacherId: string,
  ) {
    return this.assignmentService.getTeacherAssignments(teacherId, schoolId);
  }

  @Get('/teachers/:teacherId/:schoolId/assignments/:assignmentId')
  @Roles(Role.TEACHER)
  async getTeacherAssignmentDetails(
    @Param('schoolId') schoolId: string,
    @Param('teacherId') teacherId: string,
    @Param('assignmentId') assignmentId: string,
  ) {
    return this.assignmentService.getTeacherAssignmentDetails(
      teacherId,
      schoolId,
      assignmentId,
    );
  }

  @Get('/:teacherId/:schoolId/lesson-notes')
  @Roles(Role.TEACHER)
  async getTeacherLessonNotes(
    @Param('schoolId') schoolId: string,
    @Param('teacherId') teacherId: string,
  ) {
    return this.assignmentService.getTeacherLessonNotes(teacherId, schoolId);
  }

  @Get('/students/:studentId/:schoolId/assignments')
  @Roles(Role.STUDENT)
  async getStudentAssignments(
    @Param('schoolId') schoolId: string,
    @Param('studentId') studentId: string,
  ) {
    return this.assignmentService.getStudentAssignments(studentId, schoolId);
  }

  @Get('/students/:studentId/:schoolId/assignments/:assignmentId')
  @Roles(Role.STUDENT)
  async getStudentAssignmentDetails(
    @Param('schoolId') schoolId: string,
    @Param('studentId') studentId: string,
    @Param('assignmentId') assignmentId: string,
  ) {
    return this.assignmentService.getStudentAssignmentDetails(
      studentId,
      schoolId,
      assignmentId,
    );
  }

  @Get('/students/:studentId/:schoolId/lesson-notes')
  @Roles(Role.STUDENT)
  async getStudentLessonNotes(
    @Param('schoolId') schoolId: string,
    @Param('studentId') studentId: string,
  ) {
    return this.assignmentService.getStudentLessonNotes(studentId, schoolId);
  }
}
