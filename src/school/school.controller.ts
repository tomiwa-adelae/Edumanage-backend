import { UpdateSchoolDto } from './dto/update-school.dto';
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import { PaginationDto } from 'src/common/dto/pagination.dto';
import { SchoolService } from './school.service';
import { CreateStaffDto } from './dto/create-staff.dto';
import { OnboardingStaffDto } from './dto/onboarding-staff.dto';
import type { Response, Request as ExpressRequest } from 'express';
import { AuthService } from 'src/auth/auth.service';
import { AssignTeacherDto } from './dto/assign-teacher.dto';
import { CreateStaffBulkDto } from './dto/create-staff-bulk.dto';
import { UpdateStaffDto } from './dto/update-staff.dto';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { Roles } from 'src/common/decorators/roles.decorator';
import { Role } from 'src/common/enums/role.enum';
import { Public } from 'src/decorators/public.decorator';

@Controller('schools')
@UseGuards(JwtAuthGuard, RolesGuard)
export class SchoolController {
  constructor(
    private readonly schoolService: SchoolService,
    private readonly authService: AuthService, // ✅
  ) {}

  // Get school details
  @Get('/:schoolId')
  @Public()
  async getSchool(@Param('schoolId') schoolId: string) {
    return this.schoolService.findSchool(schoolId);
  }

  // Get staffs
  @Get('/:schoolId/staffs')
  @Roles(Role.ADMINISTRATOR)
  async getSchoolStaffs(
    @Param('schoolId') schoolId: string,
    @Query() paginationDto: PaginationDto,
  ) {
    return this.schoolService.getSchoolStaffs(schoolId, paginationDto);
  }

  // Get users
  @Get('/:schoolId/users')
  @Roles(Role.ADMINISTRATOR)
  async getSchoolUsers(
    @Param('schoolId') schoolId: string,
    @Query() paginationDto: PaginationDto,
  ) {
    return this.schoolService.getSchoolUsers(schoolId, paginationDto);
  }

  // Get staff details
  @Get('/:schoolId/staffs/:username')
  @Roles(Role.ADMINISTRATOR)
  async getSchoolStaff(
    @Param('schoolId') schoolId: string,
    @Param('username') username: string,
  ) {
    return this.schoolService.getSchoolStaff(schoolId, username);
  }

  // Get teachers
  @Get('/:schoolId/teachers')
  @Roles(Role.ADMINISTRATOR)
  async getSchoolTeachers(
    @Param('schoolId') schoolId: string,
    @Query() paginationDto: PaginationDto,
  ) {
    return this.schoolService.getSchoolTeachers(schoolId, paginationDto);
  }

  // Get parents
  @Get('/:schoolId/parents')
  @Roles(Role.ADMINISTRATOR)
  async getSchoolParents(
    @Param('schoolId') schoolId: string,
    @Query() paginationDto: PaginationDto,
  ) {
    return this.schoolService.getSchoolParents(schoolId, paginationDto);
  }

  // Get admins
  @Get('/:schoolId/admins')
  @Roles(Role.ADMINISTRATOR)
  async getSchoolAdmins(@Param('schoolId') schoolId: string) {
    return this.schoolService.getSchoolAdmins(schoolId);
  }

  // Update school profile
  @Put(':schoolId')
  @Roles(Role.ADMINISTRATOR)
  async updateSchool(
    @Param('schoolId') schoolId: string,
    @Body() updateSchoolDto: UpdateSchoolDto,
  ) {
    return this.schoolService.updateSchool(schoolId, updateSchoolDto);
  }

  // Create a staff for the school
  @Post(':schoolId/staff')
  @Roles(Role.ADMINISTRATOR)
  async createStaff(
    @Param('schoolId') schoolId: string,
    @Body() createStaffDto: CreateStaffDto,
  ) {
    return await this.schoolService.createStaff(schoolId, createStaffDto);
  }

  @Post(':schoolId/staff/bulk')
  @Roles(Role.ADMINISTRATOR)
  async createMultipleStaff(
    @Param('schoolId') schoolId: string,
    @Body() dto: CreateStaffBulkDto,
  ) {
    return this.schoolService.createBulkStaff(schoolId, dto);
  }

  // Create a staff for the school
  @Post(':schoolId/staff/onboarding')
  @Public()
  async onboardingStaff(
    @Param('schoolId') schoolId: string,
    @Body() onboardingStaffDto: OnboardingStaffDto,
    @Res() res: Response,
  ) {
    const { access_token, refresh_token, user } =
      await this.schoolService.onboardingStaff(schoolId, onboardingStaffDto);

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

  // Assign Teachers to subjects or classes
  @Post(':schoolId/assign-teachers')
  @Roles(Role.ADMINISTRATOR)
  async assignTeacher(
    @Param('schoolId') schoolId: string,
    @Body() assignTeacherDto: AssignTeacherDto,
  ) {
    return await this.schoolService.assignTeacher(schoolId, assignTeacherDto);
  }

  // Get all assignments to subjects
  @Get(':schoolId/assign-teachers')
  @Roles(Role.ADMINISTRATOR)
  async getTeacherAssignments(@Param('schoolId') schoolId: string) {
    return await this.schoolService.getTeacherAssignments(schoolId);
  }

  @Put('/:schoolId/update-profile/:staffId')
  @Roles(Role.ADMINISTRATOR)
  async updateStaffProfile(
    @Param('staffId') staffId: string,
    @Param('schoolId') schoolId: string,
    @Body() updateStaffDto: UpdateStaffDto,
  ) {
    return this.schoolService.updateStaff(staffId, schoolId, updateStaffDto);
  }

  @Post('/:schoolId/reset-password/:userId')
  @Roles(Role.ADMINISTRATOR)
  async resetUserPassword(
    @Param('userId') userId: string,
    @Param('schoolId') schoolId: string,
  ) {
    return this.schoolService.resetUserPassword(userId, schoolId);
  }

  @Delete('/:schoolId/:userId')
  @Roles(Role.ADMINISTRATOR)
  async deleteUser(
    @Param('schoolId') schoolId: string,
    @Param('userId') userId: string,
  ) {
    return this.schoolService.deleteUser(schoolId, userId);
  }
}
