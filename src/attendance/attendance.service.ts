import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateAttendanceDto } from './dto/create-attendance.dto';
import { UpdateAttendanceDto } from './dto/update-attendance.dto';
import { notDeleted } from 'src/utils/prismaFilters';

@Injectable()
export class AttendanceService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateAttendanceDto) {
    const { studentId, classId, schoolId, date, status, markedById } = dto;

    // Check if student exists
    const student = await this.prisma.student.findUnique({
      where: { id: studentId, user: { ...notDeleted() } },
    });
    if (!student) throw new NotFoundException('Student not found');

    // Prevent duplicate attendance record for the same date/class
    const existing = await this.prisma.attendance.findFirst({
      where: { studentId, classId, date: new Date(date) },
    });
    if (existing)
      throw new ConflictException('Attendance already marked for this student');

    const attendance = await this.prisma.attendance.create({
      data: {
        studentId,
        classId,
        schoolId,
        date: new Date(date),
        status,
        markedById,
      },
    });

    return { message: 'Attendance marked successfully', attendance };
  }

  async findAll() {
    return this.prisma.attendance.findMany({
      where: { student: { isApproved: true } },
      include: {
        student: {
          include: { user: true },
        },
        class: true,
      },
      orderBy: { date: 'desc' },
    });
  }

  async findOne(id: string) {
    const attendance = await this.prisma.attendance.findUnique({
      where: { id, student: { isApproved: true, user: { ...notDeleted() } } },
      include: { student: true, class: true },
    });
    if (!attendance) throw new NotFoundException('Attendance record not found');
    return attendance;
  }

  async update(id: string, dto: UpdateAttendanceDto) {
    return this.prisma.attendance.update({
      where: { id },
      data: dto,
    });
  }

  async remove(id: string) {
    await this.prisma.attendance.delete({ where: { id } });
    return { message: 'Attendance deleted successfully' };
  }

  async markBulkAttendance(
    classId: string,
    schoolId: string,
    markedById: string,
    date: string,
    students: { studentId: string; status: string }[],
  ) {
    const records = await Promise.all(
      students.map((s) =>
        this.prisma.attendance.upsert({
          where: {
            studentId_date_classId: {
              studentId: s.studentId,
              classId,
              date: new Date(date),
            },
          },
          update: { status: s.status as any },
          create: {
            studentId: s.studentId,
            classId,
            schoolId,
            status: s.status as any,
            markedById,
            date: new Date(date),
          },
        }),
      ),
    );

    return {
      message: 'Attendance updated successfully',
      count: records.length,
    };
  }

  async getClassAttendanceByDate(
    classId: string,
    date: string,
    schoolId: string,
  ) {
    const dateObj = new Date(date);
    const start = new Date(dateObj.setHours(0, 0, 0, 0));
    const end = new Date(dateObj.setHours(23, 59, 59, 999));

    return this.prisma.attendance.findMany({
      where: {
        classId,
        schoolId,
        date: { gte: start, lte: end },
      },
      include: {
        student: { include: { user: true } },
      },
    });
  }
}
