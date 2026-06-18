import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Res,
  Put,
  UseGuards,
  Query,
} from '@nestjs/common';
import { StudentService } from './student.service';
import { CreateStudentDto } from './dto/create-student.dto';
import { CreateStudentBulkDto } from './dto/create-student-bulk.dto';
import type { Response, Request as ExpressRequest } from 'express';
import { AuthService } from 'src/auth/auth.service';
import { OnboardingStudentDto } from './dto/onboarding-student.dto';
import { UpdateStudentDto } from './dto/update-student.dto';
import { UpdateDocumentStatusDto } from './dto/update-document-status.dto';
import { Roles } from 'src/common/decorators/roles.decorator';
import { Role } from 'src/common/enums/role.enum';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { Public } from 'src/decorators/public.decorator';
import { PaginationDto } from 'src/common/dto/pagination.dto';

@Controller('students')
@UseGuards(JwtAuthGuard, RolesGuard)
export class StudentController {
  constructor(
    private readonly studentService: StudentService,
    private readonly authService: AuthService,
  ) {}

  @Get(':schoolId')
  @Roles(Role.ADMINISTRATOR)
  async getStudents(
    @Param('schoolId') schoolId: string,
    @Query() paginationDto: PaginationDto,
  ) {
    return this.studentService.getStudents(schoolId, paginationDto);
  }

  @Get(':schoolId/pending-approval')
  @Roles(Role.ADMINISTRATOR)
  async getStudentsPendingApproval(@Param('schoolId') schoolId: string) {
    return this.studentService.getStudentsPendingApproval(schoolId);
  }

  @Get(':schoolId/rejected-approval')
  @Roles(Role.ADMINISTRATOR)
  async getRejectedStudentsApproval(@Param('schoolId') schoolId: string) {
    return this.studentService.getRejectedStudentsApproval(schoolId);
  }

  @Get(':id/:schoolId/documents')
  @Roles(Role.STUDENT)
  async getStudentDocuments(
    @Param('id') id: string,
    @Param('schoolId') schoolId: string,
  ) {
    return this.studentService.getStudentDocuments(id, schoolId);
  }

  @Get(':id/:schoolId/timeline')
  @Roles(Role.STUDENT)
  async getStudentTimeline(
    @Param('id') id: string,
    @Param('schoolId') schoolId: string,
  ) {
    return this.studentService.getStudentTimeline(id, schoolId);
  }

  @Get('pending/:username/:schoolId/')
  @Roles(Role.ADMINISTRATOR)
  async getPendingStudentDetails(
    @Param('username') username: string,
    @Param('schoolId') schoolId: string,
  ) {
    return this.studentService.getPendingStudentDetails(username, schoolId);
  }

  @Get(':username/:schoolId/')
  @Roles(Role.STUDENT, Role.ADMINISTRATOR)
  async getStudentDetails(
    @Param('username') username: string,
    @Param('schoolId') schoolId: string,
  ) {
    return this.studentService.getStudentDetails(username, schoolId);
  }

  @Get(':studentId/:schoolId/attendances')
  @Roles(Role.STUDENT)
  async getStudentAttendances(
    @Param('studentId') studentId: string,
    @Param('schoolId') schoolId: string,
  ) {
    return this.studentService.getStudentAttendances(studentId, schoolId);
  }

  @Post(':schoolId')
  @Roles(Role.ADMINISTRATOR)
  async createStudent(
    @Param('schoolId') schoolId: string,
    @Body() dto: CreateStudentDto,
  ) {
    return this.studentService.createStudent(schoolId, dto);
  }

  @Post(':schoolId/bulk')
  @Roles(Role.ADMINISTRATOR)
  async createBulkStudents(
    @Param('schoolId') schoolId: string,
    @Body() dto: CreateStudentBulkDto,
  ) {
    return this.studentService.createBulkStudents(schoolId, dto);
  }

  // Create a staff for the school
  @Post(':schoolID/onboarding')
  @Public()
  async onboardingStudent(
    @Param('schoolID') schoolID: string,
    @Body() onboardingStudentDto: OnboardingStudentDto,
    @Res() res: Response,
  ) {
    const { access_token, refresh_token, user } =
      await this.studentService.onboardingStudent(
        schoolID,
        onboardingStudentDto,
      );

    const cookieOptions = this.authService.getCookieOptions(); // ✅ use it from service

    res.cookie('refreshToken', refresh_token, {
      ...cookieOptions,
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    res.cookie('accessToken', access_token, {
      ...cookieOptions,
      maxAge: 1 * 24 * 60 * 60 * 1000, // 15 minutes
    });

    return res.json({
      user,
      accessToken: access_token,
      refreshToken: refresh_token,
      message: `Welcome onboard, ${user.firstName}`,
    });
  }

  @Post(':schoolId/approval/:studentId')
  @Roles(Role.ADMINISTRATOR)
  async approveStudent(
    @Param('schoolId') schoolId: string,
    @Param('studentId') studentId: string,
    @Body() dto?: UpdateStudentDto,
  ) {
    return this.studentService.approveStudent(schoolId, studentId, dto);
  }

  @Post(':schoolId/rejection/:studentId')
  @Roles(Role.ADMINISTRATOR)
  async rejectStudent(
    @Param('schoolId') schoolId: string,
    @Param('studentId') studentId: string,
    @Body() dto?: UpdateStudentDto,
  ) {
    return this.studentService.rejectStudent(schoolId, studentId, dto);
  }

  @Put('/:schoolId/update-profile/:id')
  @Roles(Role.ADMINISTRATOR, Role.STUDENT)
  async updateStudentProfile(
    @Param('id') id: string,
    @Param('schoolId') schoolId: string,
    @Body() updateStudentDto: UpdateStudentDto,
  ) {
    return this.studentService.updateStudent(id, schoolId, updateStudentDto);
  }

  @Put('/:documentId/:studentId/:schoolId/update-document/:type')
  @Roles(Role.ADMINISTRATOR)
  async updateDocumentStatus(
    @Param('documentId') documentId: string,
    @Param('studentId') studentId: string,
    @Param('schoolId') schoolId: string,
    @Param('type') type: string,
    @Body() dto?: UpdateDocumentStatusDto,
  ) {
    return this.studentService.updateDocumentStatus(
      documentId,
      studentId,
      schoolId,
      type,
      dto,
    );
  }

  @Patch(':studentId/onboarding-complete')
  async markOnboardingComplete(
    @Param('studentId') studentId: string,
    @Body('schoolId') schoolId: string,
  ) {
    return this.studentService.markOnboardingComplete(studentId, schoolId);
  }
}
