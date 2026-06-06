import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ConflictException,
  Logger,
  InternalServerErrorException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import * as bcrypt from 'bcryptjs';
import slugify from 'slugify';
import { generatePassword } from 'src/utils/password.util';
import { sendEmail } from 'src/utils/send-email.util';
import { CreateStudentDto } from './dto/create-student.dto';
import { StudentWelcomeEmail } from 'src/emails/student-welcome-email';
import { ParentWelcomeEmail } from 'src/emails/parent-welcome-email';
import { ParentLinkedEmail } from 'src/emails/parent-linked-email';
import { CreateStudentBulkDto } from './dto/create-student-bulk.dto';
import { OnboardingStudentDto } from './dto/onboarding-student.dto';
import { AuthService } from 'src/auth/auth.service';
import { StudentOnboardingWelcomeEmail } from 'src/emails/student-onboarding-welcome-email';
import Mailjet from 'node-mailjet';
import { StudentApprovedEmail } from 'src/emails/student-approved-email';
import { StudentRejectedEmail } from 'src/emails/student-rejected-email';
import { UpdateStudentDto } from './dto/update-student.dto';
import { Prisma } from '@prisma/client';
import { UpdateDocumentStatusDto } from './dto/update-document-status.dto';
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
export class StudentService {
  private readonly logger = new Logger(StudentService.name);

  constructor(
    private prisma: PrismaService,
    private authService: AuthService,
  ) {}

  async addTimeline(
    studentId: string,
    eventType: string,
    description: string,
    prismaClient: PrismaService | Prisma.TransactionClient = this.prisma,
    status?: string,
  ) {
    await prismaClient.studentTimeline.create({
      data: {
        studentId,
        eventType,
        description,
        status,
      },
    });
  }

  async createStudent(schoolId: string, dto: CreateStudentDto) {
    if (!schoolId) throw new NotFoundException('School ID not found');

    const school = await this.prisma.school.findUnique({
      where: { id: schoolId },
    });
    if (!school) throw new NotFoundException('School not found');

    const existingClass = await this.prisma.class.findUnique({
      where: { id: dto.classId },
    });
    if (!existingClass) throw new NotFoundException('Class not found');

    const existingUser = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (existingUser)
      throw new BadRequestException('Student with that email already exists');

    const rawPassword = generatePassword();
    const hashedPassword = await bcrypt.hash(rawPassword, 10);

    // const username = slugify(
    //   `${dto.firstName} ${dto.lastName} ${dto.otherName}`,
    // );

    let baseUsername = slugify(`${dto.firstName} ${dto.lastName}`);
    let username = baseUsername;
    let counter = 1;

    while (await this.prisma.user.findUnique({ where: { username } })) {
      // Append a number if username exists
      username = `${baseUsername}-${counter}`;
      counter++;
    }

    try {
      // Transaction ensures student, parent, and linking all succeed or fail together
      const result = await this.prisma.$transaction(async (tx) => {
        // 1️⃣ Create User
        const user = await tx.user.create({
          data: {
            firstName: dto.firstName,
            lastName: dto.lastName,
            otherName: dto.otherName,
            gender: dto.gender,
            email: dto.email,
            phoneNumber: dto.phoneNumber,
            address: dto.address,
            city: dto.city,
            state: dto.state,
            country: dto.country,
            medicalConditions: dto.medicalConditions,
            role: 'STUDENT',
            dob: dto.dob,
            username,
            password: hashedPassword,
            schoolId: school.id,
            department: dto.department,
          },
        });

        // ✅ Step 1: Generate admission number
        const currentYear = new Date().getFullYear();

        // Get last admission number for this school (if any)
        const studentCount = await this.prisma.student.count({
          where: { user: { schoolId: school?.id }, isApproved: true },
        });

        const nextNumber = studentCount + 1;
        const paddedNumber = String(nextNumber).padStart(4, '0');
        const admissionNumber = `${school.acronym || 'SCH'}-${currentYear}-${paddedNumber}`;

        // 2️⃣ Create Student
        const student = await tx.student.create({
          data: {
            userId: user.id,
            candidateNumber: dto.candidateNumber,
            examScore: dto.examScore,
            classId: dto.classId,
            parentFirstName: dto.parentFirstName,
            parentLastName: dto.parentLastName,
            parentPhoneNumber: dto.parentPhoneNumber,
            parentRelationship: dto.parentRelationship,
            parentEmail: dto.parentEmail,
            previousSchool: dto.previousSchool,
            isApproved: true,
            applicationStatus: 'approved',
            admissionNumber,
          },
        });

        // 3️⃣ Parent Handling
        let parentUser = await tx.user.findUnique({
          where: { email: dto.parentEmail },
        });

        let parent;
        if (!parentUser) {
          const parentPassword = generatePassword();
          const parentHashedPassword = await bcrypt.hash(parentPassword, 10);

          parentUser = await tx.user.create({
            data: {
              firstName: dto.parentFirstName,
              lastName: dto.parentLastName,
              email: dto.parentEmail,
              phoneNumber: dto.parentPhoneNumber,
              role: 'PARENT',
              password: parentHashedPassword,
              schoolId: school.id,
            },
          });

          parent = await tx.parent.create({ data: { userId: parentUser.id } });

          await tx.parentStudentLink.create({
            data: {
              parentId: parent.id,
              studentId: student.id,
              relation: dto.parentRelationship,
            },
          });

          // Send Parent Welcome Email (after tx)
          sendEmail({
            to: parentUser.email,
            name: parentUser.firstName,
            subject: `Welcome to ${school.name}!`,
            html: ParentWelcomeEmail({
              parentName: `${parentUser.firstName} ${parentUser.lastName}`,
              childName: `${user.firstName} ${user.lastName}`,
              schoolName: school.name,
              email: parentUser.email,
              password: parentPassword,
            }),
          });
        } else {
          parent = await tx.parent.findUnique({
            where: { userId: parentUser.id },
          });

          if (parent) {
            await tx.parentStudentLink.upsert({
              where: {
                parentId_studentId: {
                  parentId: parent.id,
                  studentId: student.id,
                },
              },
              create: {
                parentId: parent.id,
                studentId: student.id,
                relation: dto.parentRelationship,
              },
              update: {},
            });

            // Send "Linked" email
            sendEmail({
              to: parentUser.email,
              name: parentUser.firstName,
              subject: `New Student Linked to Your Account`,
              html: ParentLinkedEmail({
                parentName: `${parentUser.firstName} ${parentUser.lastName}`,
                childName: `${user.firstName} ${user.lastName}`,
                schoolName: school.name,
              }),
            });
          }
        }

        return { user, student };
      });

      // 4️⃣ Send Student Welcome Email
      await sendEmail({
        to: result.user.email,
        name: result.user.firstName,
        subject: `Welcome to ${school.name}!`,
        html: StudentWelcomeEmail({
          studentName: `${result.user.firstName} ${result.user.lastName}`,
          schoolName: school.name,
          email: result.user.email,
          password: rawPassword,
          studentClass: `${existingClass.level}${existingClass.section}`,
        }),
      });

      return {
        message: `${result.user.firstName} ${result.user.lastName} successfully added to ${existingClass.level}${existingClass.section}`,
      };
    } catch (error: any) {
      if (
        error.code === 'P2002' &&
        error.meta?.target?.includes('candidateNumber')
      ) {
        throw new ConflictException(
          'Student with this candidate number already exist.',
        );
      }

      this.logger.error(`❌ Failed to create student: ${error.message}`);
      throw new BadRequestException('Unable to create student at this time.');
    }
  }

  async createBulkStudents(schoolId: string, dto: CreateStudentBulkDto) {
    const results: any[] = [];
    const errors: any[] = [];

    for (const studentDto of dto.students) {
      try {
        // Validate class exists
        const classData = await this.prisma.class.findFirst({
          where: {
            schoolId: schoolId,
            level: studentDto.classLevel,
            section: studentDto.classSection,
          },
        });

        if (!classData) {
          errors.push({
            candidateNumber: studentDto.candidateNumber,
            email: studentDto.email,
            name: `${studentDto.firstName} ${studentDto.lastName}`,
            errorType: 'CLASS_NOT_FOUND',
            error: `Class ${studentDto.classLevel}${studentDto.classSection} does not exist`,
            suggestion: 'Check the Available Classes sheet and verify spelling',
          });
          continue;
        }

        const regularDto: CreateStudentDto | any = {
          ...studentDto,
          classId: classData.id,
        };

        await this.createStudent(schoolId, regularDto);

        results.push({
          candidateNumber: studentDto.candidateNumber,
          email: studentDto.email,
          name: `${studentDto.firstName} ${studentDto.lastName}`,
          class: `${studentDto.classLevel}${studentDto.classSection}`,
          status: 'created',
        });
      } catch (err: any) {
        let errorType = 'UNKNOWN_ERROR';
        let errorMessage = 'Failed to import student';
        let suggestion = 'Please check the data and try again';

        // Categorize errors
        if (err instanceof ConflictException) {
          errorType = 'DUPLICATE';
          errorMessage = err.message;

          if (err.message.includes('email')) {
            suggestion = 'Use a different email address';
          } else if (err.message.includes('candidateNumber')) {
            suggestion = 'Use a unique candidate number';
          }
        } else if (err instanceof BadRequestException) {
          errorType = 'VALIDATION_ERROR';
          errorMessage = err.message;
          suggestion = 'Fix validation errors and try again';
        } else if (err instanceof NotFoundException) {
          errorType = 'NOT_FOUND';
          errorMessage = err.message;
        } else if (err.code === 'P2002') {
          // Prisma unique constraint error
          errorType = 'DUPLICATE';
          const field = err.meta?.target?.[0] || 'field';
          errorMessage = `Duplicate ${field} found`;
          suggestion = `Change the ${field} to a unique value`;
        }

        errors.push({
          candidateNumber: studentDto.candidateNumber,
          email: studentDto.email,
          name: `${studentDto.firstName} ${studentDto.lastName}`,
          errorType,
          error: errorMessage,
          suggestion,
        });
      }
    }

    return {
      message: `${results.length} student(s) imported successfully, ${errors.length} failed.`,
      summary: {
        total: dto.students.length,
        successful: results.length,
        failed: errors.length,
        successRate: `${((results.length / dto.students.length) * 100).toFixed(1)}%`,
      },
      created: results,
      failed: errors,
    };
  }

  async getStudents(schoolId: string, paginationDto?: PaginationDto) {
    const school = await this.prisma.school.findUnique({
      where: { id: schoolId },
    });
    if (!school) throw new NotFoundException('School not found');

    const { page = 1, limit = 5, search, sortBy, sortOrder = 'asc' } = paginationDto || {};
    const { skip, take } = getPaginationParams(page, limit);

    // Build where clause with search
    const where: any = {
      schoolId,
      role: 'STUDENT',
      Student: { isApproved: true },
      ...notDeleted(),
    };

    if (search) {
      where.OR = [
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { otherName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { Student: { admissionNumber: { contains: search, mode: 'insensitive' } } },
        { Student: { candidateNumber: { contains: search, mode: 'insensitive' } } },
      ];
    }

    // Build orderBy clause
    let orderBy: any = { Student: { admissionNumber: sortOrder } };
    if (sortBy) {
      if (sortBy === 'admissionNumber' || sortBy === 'candidateNumber') {
        orderBy = { Student: { [sortBy]: sortOrder } };
      } else {
        orderBy = { [sortBy]: sortOrder };
      }
    }

    // Get total count for pagination
    const total = await this.prisma.user.count({ where });

    // Get paginated students
    const students = await this.prisma.user.findMany({
      where,
      include: {
        Student: {
          include: {
            Class: { include: { Teacher: { include: { user: true } } } },
          },
        },
      },
      orderBy,
      skip,
      take,
    });

    return createPaginatedResult(students, total, page, limit);
  }

  async onboardingStudent(schoolID: string, dto: OnboardingStudentDto) {
    if (dto.password !== dto.confirmPassword)
      throw new ConflictException('Password do not match');

    if (!schoolID) throw new ConflictException('ID is required');

    const school = await this.prisma.school.findUnique({ where: { schoolID } });

    if (!school) throw new NotFoundException('Oops! School not found');

    const existingStudent = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (existingStudent)
      throw new ConflictException('Student with this email already exists');

    const hashedPassword = await bcrypt.hash(dto.password, 10);

    // const username = slugify(
    //   `${dto.firstName} ${dto.lastName} ${dto.otherName}`,
    // );

    let baseUsername = slugify(`${dto.firstName} ${dto.lastName}`);
    let username = baseUsername;
    let counter = 1;

    while (await this.prisma.user.findUnique({ where: { username } })) {
      // Append a number if username exists
      username = `${baseUsername}-${counter}`;
      counter++;
    }

    try {
      // Transaction ensures student, parent, and linking all succeed or fail together
      const { user } = await this.prisma.$transaction(async (tx) => {
        // 1️⃣ Create User
        const user = await tx.user.create({
          data: {
            firstName: dto.firstName,
            lastName: dto.lastName,
            otherName: dto.otherName,
            email: dto.email,
            phoneNumber: dto.phoneNumber,
            gender: dto.gender,
            dob: dto.dob,
            address: dto.address,
            city: dto.city,
            state: dto.state,
            country: dto.country,
            medicalConditions: dto.medicalConditions,
            role: 'STUDENT',
            username,
            password: hashedPassword,
            schoolId: school.id,
            department: dto.department,
          },
        });

        // 2️⃣ Create Student
        const student = await tx.student.create({
          data: {
            userId: user.id,
            candidateNumber: dto.candidateNumber,
            examScore: dto.examScore,
            parentFirstName: dto.parentFirstName,
            parentLastName: dto.parentLastName,
            parentPhoneNumber: dto.parentPhoneNumber,
            parentRelationship: dto.parentRelationship,
            parentEmail: dto.parentEmail,
            desiredClass: dto.level,
            previousSchool: dto.previousSchool,
          },
        });

        await this.addTimeline(
          student.id,
          'Application Submitted',
          'Your application was successfully submitted',
          tx, // 👈 pass tx client here
        );

        await this.addTimeline(
          student.id,
          'Documents Review',
          'Admin is reviewing your submitted documents',
          tx,
          'pending',
        );

        // 3️⃣ Parent Handling
        let parentUser = await tx.user.findUnique({
          where: { email: dto.parentEmail },
        });

        let parent;
        if (!parentUser) {
          const parentPassword = generatePassword();
          const parentHashedPassword = await bcrypt.hash(parentPassword, 10);

          parentUser = await tx.user.create({
            data: {
              firstName: dto.parentFirstName,
              lastName: dto.parentLastName,
              email: dto.parentEmail,
              phoneNumber: dto.parentPhoneNumber,
              role: 'PARENT',
              password: parentHashedPassword,
            },
          });

          parent = await tx.parent.create({ data: { userId: parentUser.id } });

          await tx.parentStudentLink.create({
            data: {
              parentId: parent.id,
              studentId: student.id,
              relation: dto.parentRelationship,
            },
          });

          // Send Parent Welcome Email (after tx)
          sendEmail({
            to: parentUser.email,
            name: parentUser.firstName,
            subject: `Welcome to ${school.name}!`,
            html: ParentWelcomeEmail({
              parentName: `${parentUser.firstName} ${parentUser.lastName}`,
              childName: `${user.firstName} ${user.lastName}`,
              schoolName: school.name,
              email: parentUser.email,
              password: parentPassword,
            }),
          });
        } else {
          parent = await tx.parent.findUnique({
            where: { userId: parentUser.id },
          });

          if (parent) {
            await tx.parentStudentLink.upsert({
              where: {
                parentId_studentId: {
                  parentId: parent.id,
                  studentId: student.id,
                },
              },
              create: {
                parentId: parent.id,
                studentId: student.id,
                relation: dto.parentRelationship,
              },
              update: {},
            });

            // Send "Linked" email
            sendEmail({
              to: parentUser.email,
              name: parentUser.firstName,
              subject: `New Student Linked to Your Account`,
              html: ParentLinkedEmail({
                parentName: `${parentUser.firstName} ${parentUser.lastName}`,
                childName: `${user.firstName} ${user.lastName}`,
                schoolName: school.name,
              }),
            });
          }
        }
        return { user, student };
      });

      const { password, refreshToken, ...result } = user;

      // 4️⃣ Send Student Welcome Email
      await sendEmail({
        to: user.email,
        name: user.firstName,
        subject: `Welcome to ${school.name}!`,
        html: StudentOnboardingWelcomeEmail({
          studentName: `${user.firstName} ${user.lastName}`,
          schoolName: school.name,
        }),
      });

      return this.authService.login({
        id: user.id,
        email: user.email,
      });
    } catch (error: any) {
      if (
        error.code === 'P2002' &&
        error.meta?.target?.includes('candidateNumber')
      ) {
        throw new ConflictException(
          'Student with this candidate number already exist. Please login.',
        );
      }

      this.logger.error(`❌ Failed to create student: ${error.message}`);
      throw new InternalServerErrorException('Failed to create student');
    }
  }

  async getStudentsPendingApproval(schoolId: string) {
    const school = await this.prisma.school.findUnique({
      where: { id: schoolId },
    });
    if (!school) throw new NotFoundException('School not found');

    const students = await this.prisma.user.findMany({
      where: {
        schoolId,
        role: 'STUDENT',
        Student: { isApproved: false, isRejected: false },
        ...notDeleted(),
      },
      include: {
        Student: {
          select: {
            isApproved: true,
            isRejected: true,
            rejectionReason: true,
            candidateNumber: true,
            desiredClass: true,
            examScore: true,
            LGA: true,
            previousSchool: true,
            documents: {
              select: {
                name: true,
                id: true,
              },
            },
            ParentStudentLink: {
              select: {
                relation: true,
                parent: {
                  select: {
                    user: true,
                  },
                },
              },
            },
            Class: {
              include: { Teacher: { select: { user: true } } },
            },
          },
        },
      },
      orderBy: { firstName: 'asc' },
    });

    return students;
  }

  async getRejectedStudentsApproval(schoolId: string) {
    const school = await this.prisma.school.findUnique({
      where: { id: schoolId },
    });
    if (!school) throw new NotFoundException('School not found');

    const students = await this.prisma.user.findMany({
      where: {
        schoolId,
        role: 'STUDENT',
        Student: { isRejected: true, isApproved: false },
        ...notDeleted(),
      },
      include: {
        Student: {
          select: {
            isApproved: true,
            isRejected: true,
            rejectionReason: true,
            candidateNumber: true,
            desiredClass: true,
            examScore: true,
            LGA: true,
            previousSchool: true,
            ParentStudentLink: {
              select: {
                relation: true,
                parent: {
                  select: {
                    user: true,
                  },
                },
              },
            },
            Class: {
              include: { Teacher: { select: { user: true } } },
            },
          },
        },
      },
      orderBy: { firstName: 'asc' },
    });

    return students;
  }

  async approveStudent(
    schoolId: string,
    studentId: string,
    dto?: UpdateStudentDto,
  ) {
    const school = await this.prisma.school.findUnique({
      where: { id: schoolId },
    });
    if (!school) throw new NotFoundException('School not found');

    const user = await this.prisma.user.findUnique({
      where: { id: studentId, role: 'STUDENT', ...notDeleted() },
      include: { Student: true },
    });
    if (!user) throw new NotFoundException('Student not found');

    // ✅ Step 1: Generate admission number
    const currentYear = new Date().getFullYear();

    // Get last admission number for this school (if any)
    const studentCount = await this.prisma.student.count({
      where: { user: { schoolId: school?.id }, isApproved: true },
    });

    const nextNumber = studentCount + 1;
    const paddedNumber = String(nextNumber).padStart(4, '0');
    const admissionNumber = `${school.acronym || 'SCH'}-${currentYear}-${paddedNumber}`;

    await this.prisma.student.update({
      where: { userId: studentId },
      data: {
        isApproved: true,
        approvalDate: new Date(),
        applicationStatus: 'approved',
        classId: dto?.classId,
        admissionNumber,
      },
    });

    await mailjet.post('send', { version: 'v3.1' }).request({
      Messages: [
        {
          From: {
            Email: process.env.SENDER_EMAIL_ADDRESS,
            Name: 'EduManage School Management',
          },
          To: [{ Email: user.email, Name: user.firstName }],
          Subject: `Your account has been approved - ${school.name}!`,
          HTMLPart: StudentApprovedEmail({
            schoolName: school?.name,
            studentName: `${user.firstName} ${user.lastName}`,
            admissionNumber,
          }),
        },
      ],
    });

    await this.addTimeline(
      user?.Student?.id!,
      `Application approved`,
      `Your application was approved by the school admin. Your admission number is ${admissionNumber}`,
      undefined,
      'approved',
    );

    return {
      message: `${user.firstName} ${user.lastName} has been approved successfully`,
    };
  }

  async rejectStudent(
    schoolId: string,
    studentId: string,
    dto?: UpdateStudentDto,
  ) {
    const school = await this.prisma.school.findUnique({
      where: { id: schoolId },
    });
    if (!school) throw new NotFoundException('School not found');

    const user = await this.prisma.user.findUnique({
      where: { id: studentId, role: 'STUDENT', ...notDeleted() },
      include: { Student: true },
    });
    if (!user) throw new NotFoundException('Student not found');

    await this.prisma.student.update({
      where: { userId: studentId },
      data: {
        isApproved: false,
        isRejected: true,
        rejectionReason: dto?.rejectionReason,
        applicationStatus: 'rejected',
      },
    });

    await mailjet.post('send', { version: 'v3.1' }).request({
      Messages: [
        {
          From: {
            Email: process.env.SENDER_EMAIL_ADDRESS,
            Name: 'EduManage School Management',
          },
          To: [{ Email: user.email, Name: user.firstName }],
          Subject: `Application update - ${school.name}!`,
          HTMLPart: StudentRejectedEmail({
            schoolName: school?.name,
            studentName: `${user.firstName} ${user.lastName}`,
            reason: dto?.rejectionReason,
          }),
        },
      ],
    });

    await this.addTimeline(
      user?.Student?.id!,
      `Application rejected`,
      `Your application was rejected by the school admin. Reason: ${dto?.rejectionReason}`,
      undefined,
      'rejected',
    );

    return {
      message: `${user.firstName} ${user.lastName} has been rejected successfully`,
    };
  }

  async updateStudent(id: string, schoolId: string, dto: UpdateStudentDto) {
    if (!id) throw new ConflictException('ID is required');

    const school = await this.prisma.school.findUnique({
      where: { id: schoolId },
    });
    if (!school) throw new NotFoundException('School not found');

    const user = await this.prisma.user.findUnique({
      where: { id, role: 'STUDENT', schoolId: school?.id, ...notDeleted() },
      include: {
        Student: {
          include: {
            ParentStudentLink: {
              include: { parent: { include: { user: true } } },
            },
          },
        },
      },
    });

    if (!user || !user.Student)
      throw new NotFoundException('Student not found');

    // const username = slugify(
    //   `${dto.firstName} ${dto.lastName} ${dto.otherName}`,
    // );

    let baseUsername = slugify(`${dto.firstName} ${dto.lastName}`);
    let username = baseUsername;
    let counter = 1;

    while (await this.prisma.user.findUnique({ where: { username } })) {
      // Append a number if username exists
      username = `${baseUsername}-${counter}`;
      counter++;
    }

    // --- Update Student's Own Details ---
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        firstName: dto.firstName,
        lastName: dto.lastName,
        otherName: dto.otherName,
        username,
        phoneNumber: dto.phoneNumber,
        email: dto.email,
        address: dto.address,
        city: dto.city,
        state: dto.state,
        country: dto.country,
        medicalConditions: dto.medicalConditions,
        gender: dto.gender,
        dob: dto.dob,
        image: dto.image,
        department: dto.department,
      },
    });

    // --- Update Student Academic Info ---
    await this.prisma.student.update({
      where: { userId: user.id },
      data: {
        candidateNumber: dto.candidateNumber,
        previousSchool: dto.previousSchool,
        desiredClass: dto.level,
        examScore: dto.examScore,
        parentFirstName: dto.parentFirstName,
        parentLastName: dto.parentLastName,
        parentEmail: dto.parentEmail,
        parentPhoneNumber: dto.parentPhoneNumber,
        parentRelationship: dto.parentRelationship,
      },
    });

    // --- Handle Parent Logic ---
    const existingParentLink = user.Student?.ParentStudentLink?.[0];
    const existingParentUser = existingParentLink?.parent?.user;
    const oldParentEmail = existingParentUser?.email;
    const newParentEmail = dto.parentEmail;

    // ✅ CASE 1: Parent already linked and same email → update parent details
    if (existingParentUser && oldParentEmail === newParentEmail) {
      await this.prisma.user.update({
        where: { id: existingParentUser.id },
        data: {
          firstName: dto.parentFirstName,
          lastName: dto.parentLastName,
          phoneNumber: dto.parentPhoneNumber,
        },
      });

      // Update relationship (if changed)
      await this.prisma.parentStudentLink.update({
        where: {
          parentId_studentId: {
            parentId: existingParentLink.parent.id,
            studentId: user.Student.id,
          },
        },
        data: {
          relation: dto.parentRelationship,
        },
      });
    }

    // ✅ CASE 2: Parent email changed
    else if (oldParentEmail !== newParentEmail) {
      // Unlink old parent if it exists
      if (existingParentLink) {
        await this.prisma.parentStudentLink.delete({
          where: {
            parentId_studentId: {
              parentId: existingParentLink.parent.id,
              studentId: user.Student.id,
            },
          },
        });
      }

      // Check if new parent exists
      let parentUser = await this.prisma.user.findUnique({
        where: { email: newParentEmail },
      });

      let parent;
      if (!parentUser) {
        const parentPassword = generatePassword();
        const parentHashedPassword = await bcrypt.hash(parentPassword, 10);

        parentUser = await this.prisma.user.create({
          data: {
            firstName: dto.parentFirstName,
            lastName: dto.parentLastName,
            email: dto.parentEmail,
            phoneNumber: dto.parentPhoneNumber,
            role: 'PARENT',
            password: parentHashedPassword,
          },
        });

        parent = await this.prisma.parent.create({
          data: { userId: parentUser.id },
        });

        await this.prisma.parentStudentLink.create({
          data: {
            parentId: parent.id,
            studentId: user.Student.id,
            relation: dto.parentRelationship,
          },
        });

        // Send welcome email
        await sendEmail({
          to: parentUser.email,
          name: parentUser.firstName,
          subject: `Welcome to ${school.name}!`,
          html: ParentWelcomeEmail({
            parentName: `${parentUser.firstName} ${parentUser.lastName}`,
            childName: `${user.firstName} ${user.lastName}`,
            schoolName: school.name,
            email: parentUser.email,
            password: parentPassword,
          }),
        });
      } else {
        parent = await this.prisma.parent.findUnique({
          where: { userId: parentUser.id },
        });

        if (parent) {
          await this.prisma.parentStudentLink.upsert({
            where: {
              parentId_studentId: {
                parentId: parent.id,
                studentId: user.Student.id,
              },
            },
            create: {
              parentId: parent.id,
              studentId: user.Student.id,
              relation: dto.parentRelationship,
            },
            update: { relation: dto.parentRelationship },
          });

          // Send "Linked" email
          await sendEmail({
            to: parentUser.email,
            name: parentUser.firstName,
            subject: `New Student Linked to Your Account`,
            html: ParentLinkedEmail({
              parentName: `${parentUser.firstName} ${parentUser.lastName}`,
              childName: `${user.firstName} ${user.lastName}`,
              schoolName: school.name,
            }),
          });
        }
      }
    }

    // ✅ CASE 3: No parent linked before → create new parent
    else if (!existingParentLink) {
      const parentPassword = generatePassword();
      const parentHashedPassword = await bcrypt.hash(parentPassword, 10);

      const newParentUser = await this.prisma.user.create({
        data: {
          firstName: dto.parentFirstName,
          lastName: dto.parentLastName,
          email: dto.parentEmail,
          phoneNumber: dto.parentPhoneNumber,
          role: 'PARENT',
          password: parentHashedPassword,
        },
      });

      const parent = await this.prisma.parent.create({
        data: { userId: newParentUser.id },
      });

      await this.prisma.parentStudentLink.create({
        data: {
          parentId: parent.id,
          studentId: user.Student.id,
          relation: dto.parentRelationship,
        },
      });

      await sendEmail({
        to: newParentUser.email,
        name: newParentUser.firstName,
        subject: `Welcome to ${school.name}!`,
        html: ParentWelcomeEmail({
          parentName: `${newParentUser.firstName} ${newParentUser.lastName}`,
          childName: `${user.firstName} ${user.lastName}`,
          schoolName: school.name,
          email: newParentUser.email,
          password: parentPassword,
        }),
      });
    }

    const updatedStudent = await this.prisma.user.findUnique({
      where: { id: user.id },
      include: {
        school: true,
        schoolRoles: true,
        Student: {
          include: {
            Class: true,
            ParentStudentLink: {
              select: {
                relation: true,
                parent: {
                  select: {
                    user: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    await this.addTimeline(
      user.Student.id,
      'PROFILE_UPDATE',
      'Student updated their profile information.',
    );

    return { message: 'Profile successfully updated', user: updatedStudent };
  }

  async getStudentDocuments(id: string, schoolId: string) {
    if (!id || !schoolId)
      throw new ConflictException('Oops! UserID and SchoolID not found');

    const school = await this.prisma.school.findUnique({
      where: { id: schoolId },
    });
    if (!school) throw new NotFoundException('Oops! School not found');

    const user = await this.prisma.user.findUnique({
      where: {
        id,
        role: 'STUDENT',
        schoolId: school.id,
        ...notDeleted(),
      },
    });

    if (!user) throw new NotFoundException('Student not found');

    const student = await this.prisma.student.findUnique({
      where: {
        userId: user.id,
      },
    });

    if (!student) throw new NotFoundException('Student not found');

    const documents = await this.prisma.studentDocument.findMany({
      where: {
        studentId: student.id,
      },
      orderBy: { createdAt: 'asc' },
    });

    return documents;
  }

  async getStudentTimeline(id: string, schoolId: string) {
    if (!id || !schoolId)
      throw new ConflictException('UserID and SchoolID required');

    const school = await this.prisma.school.findUnique({
      where: { id: schoolId },
    });
    if (!school) throw new NotFoundException('School not found');

    const user = await this.prisma.user.findUnique({
      where: { id, schoolId, role: 'STUDENT', ...notDeleted() },
      include: { Student: true },
    });
    if (!user || !user.Student)
      throw new NotFoundException('Student not found');

    const timeline = await this.prisma.studentTimeline.findMany({
      where: { studentId: user.Student.id },
      orderBy: { createdAt: 'asc' },
    });

    return timeline;
  }

  async getPendingStudentDetails(username: string, schoolId: string) {
    if (!username || !schoolId)
      throw new ConflictException('Student username is required');

    const school = await this.prisma.school.findUnique({
      where: { id: schoolId },
    });

    if (!school) throw new NotFoundException('Oops! School not found');

    const student = await this.prisma.user.findUnique({
      where: {
        username,
        role: 'STUDENT',
        schoolId: school.id,
        Student: {
          isApproved: false,
        },
        ...notDeleted(),
      },
      include: {
        Student: {
          include: {
            documents: true,
            Class: true,
            ParentStudentLink: {
              include: { parent: { include: { user: true } } },
            },
          },
        },
      },
    });

    if (!student) throw new NotFoundException('Student not found');
    return student;
  }

  async getStudentDetails(username: string, schoolId: string) {
    if (!username || !schoolId)
      throw new ConflictException('Student username is required');

    const school = await this.prisma.school.findUnique({
      where: { id: schoolId },
    });

    if (!school) throw new NotFoundException('Oops! School not found');

    const student = await this.prisma.user.findUnique({
      where: {
        username,
        role: 'STUDENT',
        schoolId: school.id,
        Student: {
          isApproved: true,
        },
        ...notDeleted(),
      },
      include: {
        Student: {
          include: {
            documents: true,
            Class: true,
            ParentStudentLink: {
              include: { parent: { include: { user: true } } },
            },
            Attendance: true,
          },
        },
      },
    });

    if (!student) throw new NotFoundException('Student not found');
    return student;
  }

  async updateDocumentStatus(
    documentId: string,
    studentId: string,
    schoolId: string,
    type: string,
    dto?: UpdateDocumentStatusDto,
  ) {
    if (!documentId || !studentId || !schoolId || !type)
      throw new ConflictException('Oops! The IDs are not complete');

    const school = await this.prisma.school.findUnique({
      where: { id: schoolId },
    });

    if (!school) throw new NotFoundException('Oops! School not found');

    const student = await this.prisma.user.findUnique({
      where: {
        id: studentId,
        role: 'STUDENT',
        schoolId: school.id,
        ...notDeleted(),
      },
      include: { Student: true },
    });

    if (!student) throw new NotFoundException('Oops! Student not found');

    const document = await this.prisma.studentDocument.update({
      where: { id: documentId, studentId: student?.Student?.id },
      data: {
        status: type,
        verified: type === 'approved' ? true : false,
        remarks: dto?.remarks,
      },
    });

    await this.addTimeline(
      student?.Student?.id!,
      `Document ${type}`,
      `${document.name
        .split('_')
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ')} was ${type} by the school admin`,
      undefined,
      type,
    );

    return {
      message: `Document successfully ${type}`,
      document,
    };
  }

  async markOnboardingComplete(studentId: string, schoolId: string) {
    if (!studentId || !schoolId)
      throw new ConflictException('Missing required IDs');

    const school = await this.prisma.school.findUnique({
      where: { id: schoolId },
    });

    if (!school) throw new NotFoundException('School not found');

    const user = await this.prisma.user.findUnique({
      where: {
        id: studentId,
        role: 'STUDENT',
        schoolId: school.id,
        ...notDeleted(),
      },
    });

    if (!user) throw new NotFoundException('User not found');

    const updated = await this.prisma.student.update({
      where: { userId: user.id },
      data: { completedOnboarding: true },
    });

    return {
      message: 'Onboarding completed successfully',
      student: updated,
    };
  }

  async getStudentAttendances(studentId: string, schoolId: string) {
    if (!studentId || !schoolId)
      throw new ConflictException('Missing required IDs');

    const school = await this.prisma.school.findUnique({
      where: { id: schoolId },
    });

    if (!school) throw new NotFoundException('School not found');

    const user = await this.prisma.user.findUnique({
      where: {
        id: studentId,
        role: 'STUDENT',
        schoolId: school.id,
        ...notDeleted(),
      },
    });

    if (!user) throw new NotFoundException('User not found');

    const student = await this.prisma.student.findUnique({
      where: { userId: user?.id },
    });

    if (!student || !student?.classId)
      throw new NotFoundException('Student not found');

    const attendances = await this.prisma.attendance.findMany({
      where: {
        classId: student?.classId,
        studentId: student.id,
      },
    });

    return attendances;
  }
}
