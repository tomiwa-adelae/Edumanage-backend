import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateTeacherDto } from './dto/create-teacher.dto';
import { UpdateTeacherDto } from './dto/update-teacher.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { notDeleted } from 'src/utils/prismaFilters';
import { PaginationDto } from 'src/common/dto/pagination.dto';
import {
  getPaginationParams,
  createPaginatedResult,
} from 'src/utils/pagination.helper';

@Injectable()
export class TeacherService {
  constructor(private prisma: PrismaService) {}

  async getTeacherClasses(teacherId: string, schoolId: string) {
    if (!schoolId) throw new NotFoundException('School ID not found');
    if (!teacherId) throw new NotFoundException('Teacher ID not found');

    const school = await this.prisma.school.findUnique({
      where: { id: schoolId },
    });

    if (!school) throw new NotFoundException('School not found');

    const user = await this.prisma.user.findUnique({
      where: { id: teacherId, schoolId: school.id, ...notDeleted() },
    });

    if (!user) throw new NotFoundException('Teacher not found');

    const teacher = await this.prisma.teacher.findUnique({
      where: { userId: user.id },
    });

    if (!teacher) throw new NotFoundException('Oops! Teacher not found');

    const classes = await this.prisma.class.findMany({
      where: {
        teacherId: teacher.id,
      },
      select: {
        level: true,
        section: true,
        id: true,
        department: true,
        capacity: true,
        _count: {
          select: {
            students: true,
          },
        },
      },
    });

    return classes;
  }
  async getTeacherSubjects(teacherId: string, schoolId: string) {
    if (!schoolId) throw new NotFoundException('School ID not found');
    if (!teacherId) throw new NotFoundException('Teacher ID not found');

    const school = await this.prisma.school.findUnique({
      where: { id: schoolId },
    });

    if (!school) throw new NotFoundException('School not found');

    const user = await this.prisma.user.findUnique({
      where: { id: teacherId, schoolId: school.id, ...notDeleted() },
    });

    if (!user) throw new NotFoundException('Teacher not found');

    const teacher = await this.prisma.teacher.findUnique({
      where: { userId: user.id },
    });

    if (!teacher) throw new NotFoundException('Oops! Teacher not found');

    const subjects = await this.prisma.teacherAssignment.findMany({
      where: {
        teacherId: teacher.id,
      },
      select: {
        Subject: {
          select: {
            name: true,
            id: true,
            department: true,
          },
        },
      },
    });

    return subjects;
  }

  async getStudentInClass(
    teacherId: string,
    schoolId: string,
    classId: string,
  ) {
    if (!schoolId) throw new NotFoundException('School ID not found');
    if (!teacherId) throw new NotFoundException('Teacher ID not found');
    if (!classId) throw new NotFoundException('Class ID not found');

    const school = await this.prisma.school.findUnique({
      where: { id: schoolId },
    });

    if (!school) throw new NotFoundException('School not found');

    const user = await this.prisma.user.findUnique({
      where: { id: teacherId, schoolId: school.id, ...notDeleted() },
    });

    if (!user) throw new NotFoundException('Teacher not found');

    const teacher = await this.prisma.teacher.findUnique({
      where: { userId: user.id },
    });

    if (!teacher) throw new NotFoundException('Oops! Teacher not found');

    const existingClass = await this.prisma.class.findUnique({
      where: { id: classId },
    });

    if (!existingClass) throw new NotFoundException('Oops! Class not found');

    const students = await this.prisma.user.findMany({
      where: {
        Student: {
          classId: existingClass.id,
          isApproved: true,
        },
      },
      include: { Student: { include: { Class: true } } },
    });

    return students;
  }

  async getTeacherStudents(
    schoolId: string,
    teacherId: string,
    paginationDto?: PaginationDto,
  ) {
    const school = await this.prisma.school.findUnique({
      where: { id: schoolId },
    });
    if (!school) throw new NotFoundException('School not found');

    // Get the teacher record
    const user = await this.prisma.user.findUnique({
      where: { id: teacherId, schoolId: school.id, ...notDeleted() },
    });

    if (!user) throw new NotFoundException('Teacher not found');

    const teacher = await this.prisma.teacher.findUnique({
      where: { userId: user.id },
    });

    if (!teacher) throw new NotFoundException('Oops! Teacher not found');

    // Get all class IDs for this teacher
    const teacherClasses = await this.prisma.class.findMany({
      where: { teacherId: teacher.id },
      select: { id: true },
    });

    const classIds = teacherClasses.map((c) => c.id);

    const {
      page = 1,
      limit = 5,
      search,
      sortBy,
      sortOrder = 'asc',
    } = paginationDto || {};
    const { skip, take } = getPaginationParams(page, limit);

    // Build where clause with search - only students in teacher's classes
    const where: any = {
      schoolId,
      role: 'STUDENT',
      Student: {
        isApproved: true,
        classId: { in: classIds },
      },
      ...notDeleted(),
    };

    if (search) {
      where.OR = [
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { otherName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        {
          Student: {
            admissionNumber: { contains: search, mode: 'insensitive' },
          },
        },
        {
          Student: {
            candidateNumber: { contains: search, mode: 'insensitive' },
          },
        },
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

  async getTeacherStudentDetails(
    schoolId: string,
    teacherId: string,
    username: string,
  ) {
    if (!username || !schoolId)
      throw new ConflictException('Student username is required');

    const school = await this.prisma.school.findUnique({
      where: { id: schoolId },
    });
    if (!school) throw new NotFoundException('School not found');

    // Get the teacher record
    const user = await this.prisma.user.findUnique({
      where: { id: teacherId, schoolId: school.id, ...notDeleted() },
    });

    if (!user) throw new NotFoundException('Teacher not found');

    const teacher = await this.prisma.teacher.findUnique({
      where: { userId: user.id },
    });

    if (!teacher) throw new NotFoundException('Oops! Teacher not found');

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
            assignmentSubmissions: { include: { Assignment: true } },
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

  async getTeacherStudentAssignments(
    schoolId: string,
    teacherId: string,
    username: string,
  ) {
    if (!username || !schoolId)
      throw new ConflictException('Student username is required');

    const school = await this.prisma.school.findUnique({
      where: { id: schoolId },
    });
    if (!school) throw new NotFoundException('School not found');

    // Get the teacher record
    const user = await this.prisma.user.findUnique({
      where: { id: teacherId, schoolId: school.id, ...notDeleted() },
    });

    if (!user) throw new NotFoundException('Teacher not found');

    const teacher = await this.prisma.teacher.findUnique({
      where: { userId: user.id },
    });

    if (!teacher) throw new NotFoundException('Oops! Teacher not found');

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
        school: true,
        Student: {
          include: {
            documents: true,
            assignmentSubmissions: { include: { Assignment: true } },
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

    const assignments = await this.prisma.assignment.findMany({
      where: {
        classId: student.Student?.Class?.id,
        schoolId: student?.school?.id,
        type: 'ASSIGNMENT',
      },
      include: {
        subject: true,
        attachments: true,
        Teacher: { include: { user: true } },
        Class: true,
        assignmentSubmissions: {
          where: {
            studentId: student.Student?.id,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return assignments;
  }
}
