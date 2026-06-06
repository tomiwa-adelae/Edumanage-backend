import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateAssignmentDto } from './dto/create-assignment.dto';
import { UpdateAssignmentDto } from './dto/update-assignment.dto';
import slugify from 'slugify';
import { notDeleted } from 'src/utils/prismaFilters';

@Injectable()
export class AssignmentService {
  constructor(private prisma: PrismaService) {}

  async create(createAssignmentDto: CreateAssignmentDto) {
    const { attachments, ...assignmentData } = createAssignmentDto;

    const user = await this.prisma.user.findUnique({
      where: { id: assignmentData.teacherId, role: 'TEACHER' },
    });

    if (!user) throw new NotFoundException('Oops! Teacher not found');

    const teacher = await this.prisma.teacher.findUnique({
      where: { userId: user.id },
    });

    if (!teacher) throw new NotFoundException('Oops! Teacher not found');

    const existingClass = await this.prisma.class.findUnique({
      where: { id: assignmentData.classId },
    });

    const slug = slugify(
      `${assignmentData.title} ${existingClass?.level} ${existingClass?.section}`,
    );

    // Create assignment and nested attachments
    const assignment = await this.prisma.assignment.create({
      data: {
        title: assignmentData.title,
        classId: assignmentData.classId,
        teacherId: teacher.id,
        schoolId: assignmentData.schoolId,
        dueDate: assignmentData.dueDate,
        description: assignmentData.description,
        instructions: assignmentData.instructions,
        totalMarks: Number(assignmentData.totalMarks),
        type: assignmentData.type,
        slug,
        subjectId: assignmentData.subjectId,
        attachments: {
          create: attachments.map((file) => ({
            fileName: file.fileName,
            fileUrl: file.fileUrl,
            fileType: file.fileType,
            fileSize: file.fileSize,
          })),
        },
      },
      include: { attachments: true },
    });

    return { message: `${assignment.type} created successfully`, assignment };
  }

  async getAllTeacherAssignmentDocuments(teacherId: string, schoolId: string) {
    if (!teacherId || !schoolId) throw new NotFoundException('ID is required');

    const school = await this.prisma.school.findUnique({
      where: { id: schoolId },
    });

    if (!school) throw new NotFoundException('Oops! School not found');

    const user = await this.prisma.user.findUnique({
      where: { id: teacherId, role: 'TEACHER', ...notDeleted() },
    });

    if (!user) throw new NotFoundException('Oops! Teacher not found');

    const teacher = await this.prisma.teacher.findUnique({
      where: { userId: user.id },
    });

    if (!teacher) throw new NotFoundException('Oops! Teacher not found');

    const assignments = await this.prisma.assignment.findMany({
      where: { schoolId: school.id, teacherId: teacher.id },
      include: {
        subject: true,
        attachments: true,
        Class: { include: { students: true } },
        assignmentSubmissions: { include: { Student: true } },
      },
    });

    return assignments;
  }

  async getTeacherAssignments(teacherId: string, schoolId: string) {
    if (!teacherId || !schoolId) throw new NotFoundException('ID is required');

    const school = await this.prisma.school.findUnique({
      where: { id: schoolId },
    });

    if (!school) throw new NotFoundException('Oops! School not found');

    const user = await this.prisma.user.findUnique({
      where: { id: teacherId, role: 'TEACHER', ...notDeleted() },
    });

    if (!user) throw new NotFoundException('Oops! Teacher not found');

    const teacher = await this.prisma.teacher.findUnique({
      where: { userId: user.id },
    });

    if (!teacher) throw new NotFoundException('Oops! Teacher not found');

    const assignments = await this.prisma.assignment.findMany({
      where: { schoolId: school.id, teacherId: teacher.id, type: 'ASSIGNMENT' },
      include: {
        subject: true,
        attachments: true,
        Class: { include: { students: true } },
        assignmentSubmissions: { include: { Student: true } },
      },
    });

    return assignments;
  }
  async getTeacherLessonNotes(teacherId: string, schoolId: string) {
    if (!teacherId || !schoolId) throw new NotFoundException('ID is required');

    const school = await this.prisma.school.findUnique({
      where: { id: schoolId },
    });

    if (!school) throw new NotFoundException('Oops! School not found');

    const user = await this.prisma.user.findUnique({
      where: { id: teacherId, role: 'TEACHER', ...notDeleted() },
    });

    if (!user) throw new NotFoundException('Oops! Teacher not found');

    const teacher = await this.prisma.teacher.findUnique({
      where: { userId: user.id },
    });

    if (!teacher) throw new NotFoundException('Oops! Teacher not found');

    const assignments = await this.prisma.assignment.findMany({
      where: {
        schoolId: school.id,
        teacherId: teacher.id,
        type: 'LESSON-NOTE',
      },
      include: {
        subject: true,
        attachments: true,
        Class: { include: { students: true } },
        assignmentSubmissions: { include: { Student: true } },
      },
    });

    return assignments;
  }

  async getStudentAssignments(studentId: string, schoolId: string) {
    if (!studentId || !schoolId)
      throw new NotFoundException('IDs are required');

    const school = await this.prisma.school.findUnique({
      where: { id: schoolId },
    });

    if (!school) throw new NotFoundException('Oops! School not found');

    const user = await this.prisma.user.findUnique({
      where: {
        id: studentId,
        role: 'STUDENT',
        schoolId: school.id,
        ...notDeleted(),
      },
    });

    if (!user) throw new NotFoundException('Oops! Student not found');

    const student = await this.prisma.student.findUnique({
      where: { userId: user.id },
      include: { Class: true },
    });

    if (!student) throw new NotFoundException('Oops! Student not found');

    if (!student.classId)
      throw new NotFoundException('Student is not assigned to any class');

    const assignments = await this.prisma.assignment.findMany({
      where: {
        schoolId: school.id,
        classId: student.classId,
        type: 'ASSIGNMENT',
      },
      include: {
        subject: true,
        attachments: true,
        Teacher: { include: { user: true } },
        Class: true,
        assignmentSubmissions: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return assignments;
  }

  async getStudentAssignmentDetails(
    studentId: string,
    schoolId: string,
    assignmentId: string,
  ) {
    if (!studentId || !schoolId || !assignmentId)
      throw new NotFoundException('IDs are required');

    const school = await this.prisma.school.findUnique({
      where: { id: schoolId },
    });

    if (!school) throw new NotFoundException('Oops! School not found');

    const user = await this.prisma.user.findUnique({
      where: {
        id: studentId,
        role: 'STUDENT',
        schoolId: school.id,
        ...notDeleted(),
      },
    });

    if (!user) throw new NotFoundException('Oops! Student not found');

    const student = await this.prisma.student.findUnique({
      where: { userId: user.id },
      include: { Class: true },
    });

    if (!student) throw new NotFoundException('Oops! Student not found');

    if (!student.classId)
      throw new NotFoundException('Student is not assigned to any class');

    const assignment = await this.prisma.assignment.findFirst({
      where: { OR: [{ id: assignmentId }, { slug: assignmentId }] },
      include: {
        subject: true,
        attachments: true,
        Teacher: { include: { user: true } },
        Class: true,
        assignmentSubmissions: { include: { attachments: true } },
      },
    });

    return assignment;
  }

  async getTeacherAssignmentDetails(
    teacherId: string,
    schoolId: string,
    assignmentId: string,
  ) {
    if (!teacherId || !schoolId || !assignmentId)
      throw new NotFoundException('IDs are required');

    const school = await this.prisma.school.findUnique({
      where: { id: schoolId },
    });

    if (!school) throw new NotFoundException('Oops! School not found');

    const user = await this.prisma.user.findUnique({
      where: {
        id: teacherId,
        role: 'TEACHER',
        schoolId: school.id,
        ...notDeleted(),
      },
    });

    if (!user) throw new NotFoundException('Oops! Student not found');

    const teacher = await this.prisma.teacher.findUnique({
      where: { userId: user.id },
    });

    if (!teacher) throw new NotFoundException('Oops! Teacher not found');

    const assignment = await this.prisma.assignment.findFirst({
      where: { OR: [{ id: assignmentId }, { slug: assignmentId }] },
      include: {
        subject: true,
        attachments: true,
        Class: { include: { students: true } },
        assignmentSubmissions: {
          include: { attachments: true, Student: { include: { user: true } } },
        },
      },
    });

    return assignment;
  }

  async getStudentLessonNotes(studentId: string, schoolId: string) {
    if (!studentId || !schoolId)
      throw new NotFoundException('IDs are required');

    const school = await this.prisma.school.findUnique({
      where: { id: schoolId },
    });

    if (!school) throw new NotFoundException('Oops! School not found');

    const user = await this.prisma.user.findUnique({
      where: {
        id: studentId,
        role: 'STUDENT',
        schoolId: school.id,
        ...notDeleted(),
      },
    });

    if (!user) throw new NotFoundException('Oops! Student not found');

    const student = await this.prisma.student.findUnique({
      where: { userId: user.id },
      include: { Class: true },
    });

    if (!student) throw new NotFoundException('Oops! Student not found');

    if (!student.classId)
      throw new NotFoundException('Student is not assigned to any class');

    const assignments = await this.prisma.assignment.findMany({
      where: {
        schoolId: school.id,
        classId: student.classId,
        type: 'LESSON-NOTE',
      },
      include: {
        subject: true,
        attachments: true,
        Teacher: { include: { user: true } },
        Class: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return assignments;
  }
}
