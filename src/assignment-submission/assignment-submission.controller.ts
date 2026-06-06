import {
  Controller,
  Post,
  UploadedFiles,
  Body,
  UseInterceptors,
  Param,
  Get,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { AssignmentSubmissionService } from './assignment-submission.service';
import { UploadService } from 'src/upload/upload.service';
import { CreateAssignmentSubmissionDto } from './dto/create-assignment-submission.dto';
import { GradeAssignmentDto } from './dto/grade-assignment.dto';
import { Role } from 'src/common/enums/role.enum';
import { Roles } from 'src/common/decorators/roles.decorator';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { RolesGuard } from 'src/common/guards/roles.guard';

@Controller('assignment-submissions')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AssignmentSubmissionController {
  constructor(
    private readonly submissionService: AssignmentSubmissionService,
    private readonly uploadService: UploadService,
  ) {}

  @Post('/:schoolId')
  @Roles(Role.STUDENT)
  @UseInterceptors(FilesInterceptor('attachments'))
  async submitAssignment(
    @UploadedFiles() files: Express.Multer.File[],
    @Body() body: any,
  ) {
    const { studentId, schoolId, assignmentId, comment } = body;

    // ✅ Upload attachments
    const uploadedAttachments = await Promise.all(
      files.map(async (file) => {
        const uploadResult =
          await this.uploadService.uploadAssignmentSubmissionDocument(
            studentId,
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

    const dto: CreateAssignmentSubmissionDto = {
      studentId,
      schoolId,
      assignmentId,
      comment,
      attachments: uploadedAttachments,
    };

    return this.submissionService.submitAssignment(dto);
  }

  @Get('/:schoolId/:assignmentId')
  @Roles(Role.TEACHER)
  async getAssignmentSubmissionDetails(
    @Param('schoolId') schoolId: string,
    @Param('assignmentId') assignmentId: string,
  ) {
    return this.submissionService.getAssignmentSubmissionDetails(
      schoolId,
      assignmentId,
    );
  }

  @Patch('/:schoolId/:assignmentId/grade')
  @Roles(Role.TEACHER)
  async gradeAssignment(@Body() dto: GradeAssignmentDto) {
    return this.submissionService.gradeAssignment(dto);
  }
}
