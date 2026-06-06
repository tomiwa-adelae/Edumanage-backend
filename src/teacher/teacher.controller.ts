import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { TeacherService } from './teacher.service';
import { Role } from 'src/common/enums/role.enum';
import { Roles } from 'src/common/decorators/roles.decorator';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { PaginationDto } from 'src/common/dto/pagination.dto';

@Controller('teachers')
@UseGuards(JwtAuthGuard, RolesGuard)
export class TeacherController {
  constructor(private readonly teacherService: TeacherService) {}

  @Get('/:teacherId/:schoolId/classes')
  @Roles(Role.TEACHER)
  async getTeacherClasses(
    @Param('teacherId') teacherId: string,
    @Param('schoolId') schoolId: string,
  ) {
    return this.teacherService.getTeacherClasses(teacherId, schoolId);
  }

  @Get('/:teacherId/:schoolId/subjects')
  @Roles(Role.TEACHER)
  async getTeacherSubjects(
    @Param('teacherId') teacherId: string,
    @Param('schoolId') schoolId: string,
  ) {
    return this.teacherService.getTeacherSubjects(teacherId, schoolId);
  }

  @Get('/:teacherId/:schoolId/students')
  @Roles(Role.TEACHER)
  async getStudents(
    @Param('schoolId') schoolId: string,
    @Param('teacherId') teacherId: string,
    @Query() paginationDto: PaginationDto,
  ) {
    return this.teacherService.getTeacherStudents(
      schoolId,
      teacherId,
      paginationDto,
    );
  }

  @Get('/:teacherId/:schoolId/students/:username')
  @Roles(Role.TEACHER)
  async getTeacherStudentDetails(
    @Param('schoolId') schoolId: string,
    @Param('teacherId') teacherId: string,
    @Param('username') username: string,
  ) {
    return this.teacherService.getTeacherStudentDetails(
      schoolId,
      teacherId,
      username,
    );
  }

  @Get('/:teacherId/:schoolId/students/:username/assignments')
  @Roles(Role.TEACHER)
  async getTeacherStudentAssignments(
    @Param('schoolId') schoolId: string,
    @Param('teacherId') teacherId: string,
    @Param('username') username: string,
  ) {
    return this.teacherService.getTeacherStudentAssignments(
      schoolId,
      teacherId,
      username,
    );
  }

  @Get('/:teacherId/:schoolId/:classId/students')
  @Roles(Role.TEACHER)
  async getStudentInClass(
    @Param('teacherId') teacherId: string,
    @Param('schoolId') schoolId: string,
    @Param('classId') classId: string,
  ) {
    return this.teacherService.getStudentInClass(teacherId, schoolId, classId);
  }
}
