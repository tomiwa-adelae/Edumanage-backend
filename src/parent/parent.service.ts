import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateParentDto } from './dto/create-parent.dto';
import { UpdateParentDto } from './dto/update-parent.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { notDeleted } from 'src/utils/prismaFilters';

@Injectable()
export class ParentService {
  constructor(private prisma: PrismaService) {}

  async getMyChildren(parentId: string) {
    if (!parentId) throw new NotFoundException('ID is required');

    const parent = await this.prisma.parent.findUnique({
      where: { userId: parentId, user: { ...notDeleted() } },
      include: {
        children: { include: { student: { include: { user: true } } } },
      },
    });

    return parent;
  }

  async getMyChild(parentId: string, childId: string) {
    if (!parentId || !childId) throw new NotFoundException('ID is required');

    const parent = await this.prisma.parent.findUnique({
      where: { userId: parentId, user: { ...notDeleted() } },
    });

    if (!parent) throw new NotFoundException('Oops! An error occurred');

    const child = await this.prisma.student.findUnique({
      where: { userId: childId, user: { ...notDeleted() } },
      include: { Class: true, Attendance: true, user: true },
    });

    if (!child) throw new NotFoundException('Oops! Child not found');

    if (!child.isApproved)
      throw new BadRequestException('Child has not be approved yet!');

    if (!child.classId)
      throw new BadRequestException('Child has not be given a class yet!');

    return child;
  }

  async getMyChildAssignments(parentId: string, childId: string) {
    if (!parentId || !childId) throw new NotFoundException('ID is required');

    const parent = await this.prisma.parent.findUnique({
      where: { userId: parentId, user: { ...notDeleted() } },
    });

    if (!parent) throw new NotFoundException('Oops! An error occurred');

    const child = await this.prisma.student.findUnique({
      where: { userId: childId, user: { ...notDeleted() } },
      include: {
        Class: true,
        Attendance: true,
        user: { include: { school: true } },
      },
    });

    if (!child) throw new NotFoundException('Oops! Child not found');

    if (!child.isApproved)
      throw new BadRequestException('Child has not be approved yet!');

    if (!child.classId)
      throw new BadRequestException('Child has not be given a class yet!');

    const assignments = await this.prisma.assignment.findMany({
      where: {
        classId: child?.Class?.id,
        schoolId: child?.user?.school?.id,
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
  async getMyChildAttendances(parentId: string, childId: string) {
    if (!parentId || !childId) throw new NotFoundException('ID is required');

    const parent = await this.prisma.parent.findUnique({
      where: { userId: parentId, user: { ...notDeleted() } },
    });

    if (!parent) throw new NotFoundException('Oops! An error occurred');

    const child = await this.prisma.student.findUnique({
      where: { userId: childId, user: { ...notDeleted() } },
      include: {
        Class: true,
        Attendance: true,
        user: { include: { school: true } },
      },
    });

    if (!child) throw new NotFoundException('Oops! Child not found');

    if (!child.isApproved)
      throw new BadRequestException('Child has not be approved yet!');

    if (!child.classId)
      throw new BadRequestException('Child has not be given a class yet!');

    const attendances = await this.prisma.attendance.findMany({
      where: {
        classId: child?.classId,
        studentId: child.id,
      },
    });

    return attendances;
  }
}
