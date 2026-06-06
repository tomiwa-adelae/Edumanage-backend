import { Controller, Post, Body, Param, Get, UseGuards } from '@nestjs/common';
import { SubjectService } from './subject.service';
import { CreateSubjectDto } from './dto/create-subject.dto';
import { BulkCreateSubjectDto } from './dto/bulk-create-subject.dto';
import { Role } from 'src/common/enums/role.enum';
import { Roles } from 'src/common/decorators/roles.decorator';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { RolesGuard } from 'src/common/guards/roles.guard';

@Controller('subjects')
@UseGuards(JwtAuthGuard, RolesGuard)
export class SubjectController {
  constructor(private readonly subjectService: SubjectService) {}

  @Post(':schoolID')
  @Roles(Role.ADMINISTRATOR)
  async createSubject(
    @Param('schoolID') schoolID: string,
    @Body() createSubjectDto: CreateSubjectDto,
  ) {
    return await this.subjectService.createSubject(schoolID, createSubjectDto);
  }

  @Post(':schoolID/import')
  @Roles(Role.ADMINISTRATOR)
  async importSubjects(
    @Param('schoolID') schoolID: string,
    @Body() importDto: BulkCreateSubjectDto,
  ) {
    return this.subjectService.importSubjects(schoolID, importDto);
  }

  // Get subjects
  @Get('/:schoolID')
  @Roles(Role.ADMINISTRATOR)
  async getSchoolTeachers(@Param('schoolID') schoolID: string) {
    return this.subjectService.getSubjects(schoolID);
  }
}
