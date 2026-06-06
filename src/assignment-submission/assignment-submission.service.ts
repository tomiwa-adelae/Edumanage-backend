import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { UploadService } from 'src/upload/upload.service';
import { CreateAssignmentSubmissionDto } from './dto/create-assignment-submission.dto';
import { GradeAssignmentDto } from './dto/grade-assignment.dto';
import { notDeleted } from 'src/utils/prismaFilters';

@Injectable()
export class AssignmentSubmissionService {
  constructor(private prisma: PrismaService) {}

  async submitAssignment(dto: CreateAssignmentSubmissionDto) {
    const { studentId, schoolId, assignmentId, attachments, comment } = dto;

    // ✅ Validate Student
    const student = await this.prisma.student.findUnique({
      where: { userId: studentId, user: { ...notDeleted() } },
    });
    if (!student) throw new NotFoundException('Student not found');

    // ✅ Validate Assignment
    const assignment = await this.prisma.assignment.findUnique({
      where: { id: assignmentId },
    });
    if (!assignment) throw new NotFoundException('Assignment not found');

    // ✅ Check late submission
    const isLate =
      assignment.dueDate && new Date() > new Date(assignment.dueDate);

    const existingSubmission =
      await this.prisma.assignmentSubmission.findUnique({
        where: {
          assignmentId_studentId: { assignmentId, studentId: student.id },
        },
      });

    if (existingSubmission)
      throw new ConflictException('You have already submitted this assignment');

    // ✅ Create submission
    const submission = await this.prisma.assignmentSubmission.create({
      data: {
        assignmentId,
        studentId: student.id,
        schoolId,
        classId: student.classId!,
        comment,
        status: isLate ? 'LATE' : 'SUBMITTED',
        attachments: {
          create: attachments?.map((file) => ({
            fileName: file.fileName,
            fileUrl: file.fileUrl,
            fileType: file.fileType,
            fileSize: file.fileSize,
          })),
        },
      },
      include: { attachments: true },
    });

    return {
      message: 'Assignment submitted successfully',
      submission,
    };
  }

  async getAssignmentSubmissionDetails(schoolId: string, assignmentId: string) {
    if (!schoolId) throw new NotFoundException('IDs are required');

    const school = await this.prisma.school.findUnique({
      where: { id: schoolId },
    });
    if (!school) throw new NotFoundException('Oops! School not found');

    const assignment = await this.prisma.assignmentSubmission.findUnique({
      where: { id: assignmentId },
      include: {
        Assignment: { include: { subject: true } },
        attachments: true,
        Class: true,
        gradedBy: { include: { user: true } },
        Student: {
          include: {
            ParentStudentLink: {
              include: { parent: { include: { user: true } } },
            },
            user: true,
          },
        },
      },
    });

    return assignment;
  }

  async gradeAssignment(dto: GradeAssignmentDto) {
    const { submissionId, grade, feedback, gradedById } = dto;

    // ✅ Validate submission
    const submission = await this.prisma.assignmentSubmission.findUnique({
      where: { id: submissionId },
      include: { Assignment: true },
    });

    if (!submission) throw new NotFoundException('Submission not found');

    // ✅ Validate teacher
    const teacher = await this.prisma.teacher.findUnique({
      where: { userId: gradedById, user: { ...notDeleted() } },
    });

    if (!teacher) throw new NotFoundException('Teacher not found');

    // ✅ Check grade validity
    const total =
      submission.Assignment.totalMarks === 0
        ? 100
        : submission.Assignment.totalMarks;
    if (grade > total!)
      throw new ConflictException(`Grade cannot exceed ${total}`);

    // ✅ Update submission
    const updated = await this.prisma.assignmentSubmission.update({
      where: { id: submissionId },
      data: {
        grade,
        gradingComment: feedback,
        gradedAt: new Date(),
        gradedById: teacher.id,
        status: 'GRADED',
      },
      include: {
        Student: { include: { user: true } },
        Assignment: true,
      },
    });

    return {
      message: 'Assignment graded successfully',
      updated,
    };
  }
}
