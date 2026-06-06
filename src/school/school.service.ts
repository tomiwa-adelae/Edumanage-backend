import { AuthService } from './../auth/auth.service';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { UpdateSchoolDto } from './dto/update-school.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateStaffDto } from './dto/create-staff.dto';
import * as bcrypt from 'bcryptjs';
import Mailjet from 'node-mailjet';
import { StaffWelcomeEmail } from 'src/emails/staff-welcome-email';
import { OnboardingStaffDto } from './dto/onboarding-staff.dto';
import { StaffOnboardingWelcomeEmail } from 'src/emails/staff-onboarding-welcome-email';
import { AssignTeacherDto } from './dto/assign-teacher.dto';
import { CreateStaffBulkDto } from './dto/create-staff-bulk.dto';
import slugify from 'slugify';
import { TeacherAssignmentEmail } from 'src/emails/teacher-assignment-email';
import { generatePassword } from 'src/utils/password.util';
import { UpdateStaffDto } from './dto/update-staff.dto';
import { urlToHttpOptions } from 'url';
import { PasswordResetEmail } from 'src/emails/password-reset-email';
import { notDeleted } from 'src/utils/prismaFilters';
import { PaginationDto } from 'src/common/dto/pagination.dto';
import {
  createPaginatedResult,
  getPaginationParams,
} from 'src/utils/pagination.helper';

const mailjet = Mailjet.apiConnect(
  process.env.MAILJET_API_PUBLIC_KEY!,
  process.env.MAILJET_API_PRIVATE_KEY!,
);

@Injectable()
export class SchoolService {
  constructor(
    private prisma: PrismaService,
    private authService: AuthService,
  ) {}

  async findSchool(id: string) {
    const school = await this.prisma.school.findFirst({
      where: {
        OR: [{ id: id }, { schoolID: id }],
      },
    });
    if (!school) throw new NotFoundException();
    return school;
  }

  async updateSchool(id: string, updateSchoolDto: UpdateSchoolDto) {
    if (!id) throw new ConflictException('ID is required');

    const school = await this.prisma.school.update({
      where: { id },
      data: {
        ...updateSchoolDto,
      },
    });

    return { message: 'School profile successfully updated', school };
  }

  async createStaff(schoolID: string, createStaffDto: CreateStaffDto) {
    if (!schoolID) throw new ConflictException('ID is required');

    const school = await this.prisma.school.findUnique({ where: { schoolID } });

    if (!school) throw new NotFoundException('Oops! School not found');

    const existingStaff = await this.prisma.user.findUnique({
      where: { email: createStaffDto.email },
    });

    if (existingStaff)
      throw new ConflictException('Staff with this email already exists');

    const rawPassword = generatePassword();
    const hashedPassword = await bcrypt.hash(rawPassword, 10);

    // const username = slugify(
    //   `${createStaffDto.firstName} ${createStaffDto.lastName}`,
    // );

    let baseUsername = slugify(
      `${createStaffDto.firstName} ${createStaffDto.lastName}`,
    );
    let username = baseUsername;
    let counter = 1;

    while (await this.prisma.user.findUnique({ where: { username } })) {
      // Append a number if username exists
      username = `${baseUsername}-${counter}`;
      counter++;
    }

    // ✅ Step 1: Generate employee number
    const currentYear = new Date().getFullYear();

    // Get last admission number for this school (if any)
    const staffCount = await this.prisma.user.count({
      where: { schoolId: school?.id, role: { notIn: ['PARENT', 'STUDENT'] } },
    });

    const nextNumber = staffCount + 1;
    const paddedNumber = String(nextNumber).padStart(4, '0');
    const employeeID = `${school.acronym || 'SCH'}-${currentYear}-${paddedNumber}`;

    const newStaff = await this.prisma.user.create({
      data: {
        firstName: createStaffDto.firstName,
        lastName: createStaffDto.lastName,
        email: createStaffDto.email,
        phoneNumber: createStaffDto.phoneNumber,
        role: createStaffDto.role.toUpperCase(),
        gender: createStaffDto.gender,
        dob: createStaffDto.dob,
        address: createStaffDto.address,
        city: createStaffDto.city,
        state: createStaffDto.state,
        emergencyContactName: createStaffDto.emergencyContactName,
        emergencyPhoneNumber: createStaffDto.emergencyPhoneNumber,
        medicalConditions: createStaffDto.medicalConditions,
        password: hashedPassword,
        schoolId: school.id, // link user to school
        username,
        employeeID,
      },
    });

    // Create sub-role record
    if (createStaffDto.role.toUpperCase() === 'TEACHER') {
      await this.prisma.teacher.create({
        data: { userId: newStaff.id },
      });
    }

    if (createStaffDto.role.toUpperCase() === 'ADMIN') {
      await this.prisma.admin.create({
        data: { userId: newStaff.id, position: createStaffDto.role },
      });
    }

    const role = createStaffDto.role.toUpperCase();

    await this.prisma.userSchoolRole.upsert({
      where: {
        userId_schoolId_role: {
          userId: newStaff.id,
          schoolId: school.id,
          role: role as any, // matches SystemRole enum
        },
      },
      update: {},
      create: {
        userId: newStaff.id,
        schoolId: school.id,
        role: role as any,
      },
    });

    await mailjet.post('send', { version: 'v3.1' }).request({
      Messages: [
        {
          From: {
            Email: process.env.SENDER_EMAIL_ADDRESS,
            Name: 'EduManage School Management',
          },
          To: [{ Email: newStaff.email, Name: newStaff.firstName }],
          Subject: `Welcome to ${school.name}!`,
          HTMLPart: StaffWelcomeEmail({
            staffName: `${newStaff.firstName} ${newStaff.lastName}`,
            schoolName: school.name,
            email: newStaff.email,
            password: rawPassword,
          }),
        },
      ],
    });

    const { password, refreshToken, ...result } = newStaff;

    return {
      message: `${newStaff.firstName} ${newStaff.lastName} has been added successfully. A welcome email has been sent.`,
      result,
    };
  }

  async createBulkStaff(schoolID: string, dto: CreateStaffBulkDto) {
    const results: any[] = [];
    const errors: any[] = [];

    await Promise.allSettled(
      dto.staff.map(async (staffDto) => {
        try {
          const res = await this.createStaff(schoolID, staffDto);
          results.push({ email: staffDto.email, status: 'created' });
        } catch (err: any) {
          errors.push({
            email: staffDto.email,
            error: err.message || 'Failed to import staff',
          });
        }
      }),
    );

    return {
      message: `${results.length} staff imported, ${errors.length} failed.`,
      created: results,
      failed: errors,
    };
  }

  async onboardingStaff(
    schoolID: string,
    onboardingStaffDto: OnboardingStaffDto,
  ) {
    if (onboardingStaffDto.password !== onboardingStaffDto.confirmPassword)
      throw new ConflictException('Password do not match');

    if (!schoolID) throw new ConflictException('ID is required');

    const school = await this.prisma.school.findUnique({ where: { schoolID } });

    if (!school) throw new NotFoundException('Oops! School not found');

    const existingStaff = await this.prisma.user.findUnique({
      where: { email: onboardingStaffDto.email },
    });

    if (existingStaff)
      throw new ConflictException('Staff with this email already exists');

    const hashedPassword = await bcrypt.hash(onboardingStaffDto.password, 10);

    // const username = slugify(
    //   `${onboardingStaffDto.firstName} ${onboardingStaffDto.lastName}`,
    // );

    let baseUsername = slugify(
      `${onboardingStaffDto.firstName} ${onboardingStaffDto.lastName}`,
    );
    let username = baseUsername;
    let counter = 1;

    while (await this.prisma.user.findUnique({ where: { username } })) {
      // Append a number if username exists
      username = `${baseUsername}-${counter}`;
      counter++;
    }

    // ✅ Step 1: Generate employee number
    const currentYear = new Date().getFullYear();

    // Get last admission number for this school (if any)
    const staffCount = await this.prisma.user.count({
      where: { schoolId: school?.id, role: { notIn: ['PARENT', 'STUDENT'] } },
    });

    const nextNumber = staffCount + 1;
    const paddedNumber = String(nextNumber).padStart(4, '0');
    const employeeID = `${school.acronym || 'SCH'}-${currentYear}-${paddedNumber}`;

    const newStaff = await this.prisma.user.create({
      data: {
        firstName: onboardingStaffDto.firstName,
        lastName: onboardingStaffDto.lastName,
        email: onboardingStaffDto.email,
        phoneNumber: onboardingStaffDto.phoneNumber,
        role: onboardingStaffDto.role.toUpperCase(),
        gender: onboardingStaffDto.gender,
        dob: onboardingStaffDto.dob,
        address: onboardingStaffDto.address,
        city: onboardingStaffDto.city,
        state: onboardingStaffDto.state,
        emergencyContactName: onboardingStaffDto.emergencyContactName,
        emergencyPhoneNumber: onboardingStaffDto.emergencyPhoneNumber,
        medicalConditions: onboardingStaffDto.medicalConditions,
        password: hashedPassword,
        schoolId: school.id, // link user to school
        username,
        employeeID,
      },
    });

    const role = onboardingStaffDto.role.toUpperCase();

    // Create sub-role record
    if (onboardingStaffDto.role.toUpperCase() === 'TEACHER') {
      await this.prisma.teacher.create({
        data: { userId: newStaff.id },
      });
    }

    if (onboardingStaffDto.role.toUpperCase() === 'ADMIN') {
      await this.prisma.admin.create({
        data: { userId: newStaff.id, position: onboardingStaffDto.role },
      });
    }

    await this.prisma.userSchoolRole.upsert({
      where: {
        userId_schoolId_role: {
          userId: newStaff.id,
          schoolId: school.id,
          role: role as any, // matches SystemRole enum
        },
      },
      update: {},
      create: {
        userId: newStaff.id,
        schoolId: school.id,
        role: role as any,
      },
    });

    await mailjet.post('send', { version: 'v3.1' }).request({
      Messages: [
        {
          From: {
            Email: process.env.SENDER_EMAIL_ADDRESS,
            Name: 'EduManage School Management',
          },
          To: [{ Email: newStaff.email, Name: newStaff.firstName }],
          Subject: `Welcome to ${school.name}!`,
          HTMLPart: StaffOnboardingWelcomeEmail({
            staffName: `${newStaff.firstName} ${newStaff.lastName}`,
            schoolName: school.name,
          }),
        },
      ],
    });

    const { password, refreshToken, ...result } = newStaff;

    return this.authService.login({
      id: newStaff.id,
      email: newStaff.email,
    });
  }

  async getSchoolStaffs(id: string, paginationDto?: PaginationDto) {
    if (!id) throw new ConflictException('ID not found');

    const school = await this.prisma.school.findUnique({ where: { id } });

    if (!school) throw new NotFoundException('Oops! An error occurred');

    const {
      page = 1,
      limit = 5,
      search,
      sortBy,
      sortOrder = 'asc',
    } = paginationDto || {};
    const { skip, take } = getPaginationParams(page, limit);

    // Build where clause with search
    const where: any = {
      schoolId: id,
      role: { notIn: ['PARENT', 'STUDENT'] },
      ...notDeleted(),
    };

    if (search) {
      where.OR = [
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }

    // Build orderBy clause
    let orderBy: any = { firstName: sortOrder };
    if (sortBy) {
      orderBy = { [sortBy]: sortOrder };
    }

    // Get total count for pagination
    const total = await this.prisma.user.count({ where });

    const staffs = await this.prisma.user.findMany({
      where,
      orderBy,
      skip,
      take,
      include: {
        schoolRoles: true,
        Teacher: {
          include: {
            classes: true,
            assignments: { include: { Subject: true } },
          },
        },
      },
    });

    return createPaginatedResult(staffs, total, page, limit);
  }

  async getSchoolUsers(id: string, paginationDto?: PaginationDto) {
    if (!id) throw new ConflictException('ID not found');

    const school = await this.prisma.school.findUnique({ where: { id } });

    if (!school) throw new NotFoundException('Oops! An error occurred');

    const {
      page = 1,
      limit = 5,
      search,
      sortBy,
      sortOrder = 'asc',
    } = paginationDto || {};
    const { skip, take } = getPaginationParams(page, limit);

    // Build where clause with search
    const where: any = {
      schoolId: id,
      OR: [
        { Student: null }, // non-students (teachers, admins, etc.)
        { Student: { isApproved: true } }, // approved students
      ],
      ...notDeleted(),
    };

    if (search) {
      where.AND = [
        {
          OR: [
            { firstName: { contains: search, mode: 'insensitive' } },
            { lastName: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } },
          ],
        },
      ];
    }

    // Build orderBy clause
    let orderBy: any = { firstName: sortOrder };
    if (sortBy) {
      orderBy = { [sortBy]: sortOrder };
    }

    // Get total count for pagination
    const total = await this.prisma.user.count({ where });

    const users = await this.prisma.user.findMany({
      where,
      orderBy,
      skip,
      take,
      include: {
        Student: { include: { Class: true } },
        schoolRoles: true,
        Teacher: {
          include: {
            classes: true,
            assignments: { include: { Subject: true } },
          },
        },
      },
    });

    return createPaginatedResult(users, total, page, limit);
  }

  async getSchoolStaff(schoolId: string, username: string) {
    if (!schoolId || !username) throw new ConflictException('ID not found');

    const school = await this.prisma.school.findUnique({
      where: { id: schoolId },
    });

    if (!school) throw new NotFoundException('Oops! An error occurred');

    const staff = await this.prisma.user.findUnique({
      where: {
        schoolId: school.id,
        username: username,
        ...notDeleted(),
      },
      include: {
        schoolRoles: true,
        Teacher: {
          select: {
            classes: { include: { students: true } },
            assignments: {
              include: {
                Subject: { select: { name: true, department: true } },
              },
            },
          },
        },
      },
    });
    return staff;
  }

  async getSchoolTeachers(id: string, paginationDto?: PaginationDto) {
    if (!id) throw new ConflictException('ID not found');

    const school = await this.prisma.school.findUnique({ where: { id } });

    if (!school) throw new NotFoundException('Oops! An error occurred');

    const {
      page = 1,
      limit = 5,
      search,
      sortBy,
      sortOrder = 'asc',
    } = paginationDto || {};
    const { skip, take } = getPaginationParams(page, limit);

    // Build where clause with search
    const where: any = {
      schoolId: id,
      role: 'TEACHER',
      ...notDeleted(),
    };

    if (search) {
      where.OR = [
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        {
          Teacher: {
            assignments: {
              some: {
                Subject: { name: { contains: search, mode: 'insensitive' } },
              },
            },
          },
        },
      ];
    }

    // Build orderBy clause
    let orderBy: any = { firstName: sortOrder };
    if (sortBy) {
      orderBy = { [sortBy]: sortOrder };
    }

    // Get total count for pagination
    const total = await this.prisma.user.count({ where });

    const teachers = await this.prisma.user.findMany({
      where,
      orderBy,
      skip,
      take,
      include: {
        Teacher: {
          select: {
            classes: true,
            assignments: {
              include: {
                Subject: { select: { name: true, department: true } },
              },
            },
          },
        },
      },
    });

    return createPaginatedResult(teachers, total, page, limit);
  }

  async getSchoolParents(id: string, paginationDto?: PaginationDto) {
    if (!id) throw new ConflictException('ID not found');

    const school = await this.prisma.school.findUnique({ where: { id } });

    if (!school) throw new NotFoundException('Oops! An error occurred');

    const {
      page = 1,
      limit = 5,
      search,
      sortBy,
      sortOrder = 'asc',
    } = paginationDto || {};
    const { skip, take } = getPaginationParams(page, limit);

    // Build where clause with search
    const where: any = {
      schoolId: id,
      role: 'PARENT',
      ...notDeleted(),
    };

    if (search) {
      where.OR = [
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }

    // Build orderBy clause
    let orderBy: any = { firstName: sortOrder };
    if (sortBy) {
      orderBy = { [sortBy]: sortOrder };
    }

    // Get total count for pagination
    const total = await this.prisma.user.count({ where });

    const parents = await this.prisma.user.findMany({
      where,
      orderBy,
      skip,
      take,
      include: {
        Teacher: {
          select: {
            classes: true,
            assignments: {
              include: {
                Subject: { select: { name: true, department: true } },
              },
            },
          },
        },
      },
    });

    return createPaginatedResult(parents, total, page, limit);
  }

  async getSchoolAdmins(id: string) {
    if (!id) throw new ConflictException('ID not found');

    const school = await this.prisma.school.findUnique({ where: { id } });

    if (!school) throw new NotFoundException('Oops! An error occurred');

    const teachers = await this.prisma.user.findMany({
      where: {
        schoolId: id,
        role: 'ADMINISTRATOR',
        ...notDeleted(),
      },
      orderBy: {
        firstName: 'asc',
      },
      include: {
        Teacher: {
          select: {
            classes: true,
            assignments: {
              include: {
                Subject: { select: { name: true, department: true } },
              },
            },
          },
        },
      },
    });

    return teachers;
  }

  async assignTeacher(schoolID: string, dto: AssignTeacherDto) {
    if (!schoolID) throw new ConflictException('School ID is required');

    const school = await this.prisma.school.findUnique({ where: { schoolID } });
    if (!school) throw new NotFoundException('Oops! School not found');

    const teacher = await this.prisma.teacher.findUnique({
      where: { userId: dto.teacher, user: { ...notDeleted() } },
      include: { user: true },
    });
    if (!teacher) throw new NotFoundException('Oops! Teacher not found');

    const type = dto.type.toUpperCase();
    const subjects = dto.subjects?.length
      ? await this.prisma.subject.findMany({
          where: {
            id: { in: dto.subjects },
            schoolId: school.id,
          },
        })
      : [];

    if (dto.subjects?.length && subjects.length !== dto.subjects.length) {
      const foundIds = subjects.map((s) => s.id);
      const missing = dto.subjects.filter((id) => !foundIds.includes(id));
      throw new NotFoundException(
        `Subjects not found for IDs: ${missing.join(', ')}`,
      );
    }

    let className: string | undefined = undefined;
    let subjectNames: string[] = [];

    // CLASS ASSIGNMENT
    if (type === 'CLASS') {
      const existingClass = await this.prisma.class.findUnique({
        where: { id: dto.class },
      });
      if (!existingClass) throw new NotFoundException('Oops! Class not found');

      await this.prisma.class.update({
        where: { id: existingClass.id },
        data: { teacherId: teacher.id },
      });

      className = `${existingClass.level}${existingClass.section}`;

      // If class + subjects were provided
      if (subjects.length > 0) {
        await this.prisma.teacherAssignment.createMany({
          data: subjects.map((s) => ({
            type: 'SUBJECT',
            subjectId: s.id,
            teacherId: teacher.id,
            schoolId: school.id,
          })),
          skipDuplicates: true,
        });
        subjectNames = subjects.map((s) => s.name);
      }

      // ✉️ Send combined email
      await mailjet.post('send', { version: 'v3.1' }).request({
        Messages: [
          {
            From: {
              Email: process.env.SENDER_EMAIL_ADDRESS,
              Name: 'EduManage School Management',
            },
            To: [{ Email: teacher.user.email, Name: teacher.user.firstName }],
            Subject: `New Teaching Assignment - ${school.name}`,
            HTMLPart: TeacherAssignmentEmail({
              teacherName: `${teacher.user.firstName} ${teacher.user.lastName}`,
              schoolName: school.name,
              type: subjects.length > 0 ? 'BOTH' : 'CLASS',
              className,
              subjects: subjectNames,
              dashboardUrl: `${process.env.FRONTEND_URL}/t/dashboard`,
            }),
          },
        ],
      });

      return {
        message: `${teacher.user.firstName} assigned as class teacher to ${className}${
          subjects.length ? ` and ${subjects.length} subject(s)` : ''
        }.`,
      };
    }

    // SUBJECT ONLY ASSIGNMENT
    if (type === 'SUBJECT') {
      if (!subjects.length)
        throw new ConflictException('At least one subject must be selected');

      await this.prisma.teacherAssignment.createMany({
        data: subjects.map((s) => ({
          type: 'SUBJECT',
          subjectId: s.id,
          teacherId: teacher.id,
          schoolId: school.id,
        })),
        skipDuplicates: true,
      });

      subjectNames = subjects.map((s) => s.name);

      // ✉️ Send subject-only email
      await mailjet.post('send', { version: 'v3.1' }).request({
        Messages: [
          {
            From: {
              Email: process.env.SENDER_EMAIL_ADDRESS,
              Name: 'EduManage School Management',
            },
            To: [{ Email: teacher.user.email, Name: teacher.user.firstName }],
            Subject: `New Subject Assignment - ${school.name}`,
            HTMLPart: TeacherAssignmentEmail({
              teacherName: `${teacher.user.firstName} ${teacher.user.lastName}`,
              schoolName: school.name,
              type: 'SUBJECT',
              subjects: subjectNames,
              dashboardUrl: `${process.env.FRONTEND_URL}/t/dashboard`,
            }),
          },
        ],
      });

      return {
        message: `${teacher.user.firstName} assigned to ${subjects.length} subject(s): ${subjectNames.join(', ')}`,
      };
    }

    throw new ConflictException('Invalid assignment type');
  }

  async getTeacherAssignments(schoolID: string) {
    if (!schoolID) throw new ConflictException('ID is required');

    const school = await this.prisma.school.findUnique({ where: { schoolID } });

    if (!school) throw new NotFoundException('Oops! School not found');

    const subjects = await this.prisma.teacherAssignment.findMany({
      where: {
        type: 'SUBJECT',
        schoolId: school.id,
      },
      include: { Subject: true },
    });

    return subjects;
  }

  async updateStaff(staffId: string, schoolId: string, dto: UpdateStaffDto) {
    if (!staffId || !schoolId)
      throw new BadRequestException('IDs are required');

    const school = await this.prisma.school.findUnique({
      where: { id: schoolId },
    });
    if (!school) throw new NotFoundException('School not found');

    const staff = await this.prisma.user.findUnique({
      where: {
        id: staffId,
        role: { notIn: ['STUDENT', 'PARENT'] },
        ...notDeleted(),
      },
    });

    if (!staff) throw new NotFoundException('Staff not found');

    // const username = slugify(`${dto.firstName} ${dto.lastName} ${dto}`);

    let baseUsername = slugify(`${dto.firstName} ${dto.lastName}`);
    let username = baseUsername;
    let counter = 1;

    while (await this.prisma.user.findUnique({ where: { username } })) {
      // Append a number if username exists
      username = `${baseUsername}-${counter}`;
      counter++;
    }

    // --- Update Student's Own Details ---
    const updatedStaff = await this.prisma.user.update({
      where: { id: staff.id },
      data: {
        firstName: dto.firstName,
        lastName: dto.lastName,
        username,
        phoneNumber: dto.phoneNumber,
        email: dto.email,
        role: dto.role,
        dob: dto.dob,
        gender: dto.gender,
        address: dto.address,
        city: dto.city,
        state: dto.state,
        country: dto.country,
        emergencyContactName: dto.emergencyContactName,
        emergencyPhoneNumber: dto.emergencyPhoneNumber,
        medicalConditions: dto.medicalConditions,
      },
    });

    return { message: 'Profile successfully updated', user: updatedStaff };
  }

  async resetUserPassword(userId: string, schoolId: string) {
    if (!schoolId || !userId) throw new BadRequestException('IDs are required');

    const school = await this.prisma.school.findUnique({
      where: { id: schoolId },
    });
    if (!school) throw new NotFoundException('School not found');

    const user = await this.prisma.user.findUnique({
      where: { id: userId, schoolId: school?.id, ...notDeleted() },
    });

    if (!user) throw new NotFoundException('User not found');

    // Generate new random password
    const newPassword = generatePassword();
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update user’s password
    await this.prisma.user.update({
      where: { id: user.id },
      data: { password: hashedPassword },
    });

    // Send email to the user
    await mailjet.post('send', { version: 'v3.1' }).request({
      Messages: [
        {
          From: {
            Email: process.env.SENDER_EMAIL_ADDRESS,
            Name: 'EduManage School Management',
          },
          To: [{ Email: user.email, Name: user.firstName }],
          Subject: 'Your Password Has Been Reset',
          HTMLPart: PasswordResetEmail({
            name: `${user.firstName} ${user.lastName}`,
            schoolName: school.name,
            email: user.email,
            password: newPassword,
          }),
        },
      ],
    });

    return {
      message: `Password for ${user.firstName} ${user.lastName} has been reset successfully and emailed.`,
    };
  }

  async deleteUser(schoolId: string, userId: string) {
    if (!schoolId || !userId) throw new BadRequestException('IDs are required');

    const school = await this.prisma.school.findUnique({
      where: { id: schoolId },
    });
    if (!school) throw new NotFoundException('School not found');

    const user = await this.prisma.user.findUnique({
      where: { id: userId, schoolId: school?.id },
    });
    if (!user) throw new NotFoundException('User not found');

    await this.prisma.user.update({
      where: { id: userId, schoolId: school?.id },
      data: { isDeleted: true },
    });

    return {
      message: `${user.firstName} ${user.lastName}'s account deleted successfully`,
    };
  }
}
