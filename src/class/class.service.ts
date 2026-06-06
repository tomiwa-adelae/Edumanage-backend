import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateClassDto } from './dto/create-class.dto';
import { BulkCreateClassDto } from './dto/bulk-create-class.dto';
import { includes } from 'lodash';
import { notDeleted } from 'src/utils/prismaFilters';

@Injectable()
export class ClassService {
  constructor(private prisma: PrismaService) {}

  async createClass(schoolID: string, dto: CreateClassDto) {
    if (!schoolID) throw new ConflictException('School ID not found');

    const school = await this.prisma.school.findUnique({ where: { schoolID } });
    if (!school) throw new NotFoundException('Oops! School not found');

    // Ensure no duplicate level + section within same school
    const existing = await this.prisma.class.findUnique({
      where: {
        schoolId_level_section_department: {
          schoolId: school.id,
          level: dto.level,
          section: dto.section,
          department: dto.department || '',
        },
      },
    });
    if (existing) throw new ConflictException('This class already exists.');

    // Validate teacher exists
    const teacher = await this.prisma.teacher.findUnique({
      where: { userId: dto.teacherId, user: { ...notDeleted() } },
    });

    if (!teacher) throw new NotFoundException('Teacher not found');

    const isSenior = ['SS1', 'SS2', 'SS3'].includes(dto.level);

    const newClass = await this.prisma.class.create({
      data: {
        schoolId: school.id,
        level: dto.level,
        section: dto.section,
        teacherId: teacher.id,
        classRoomNumber: dto.classRoomNumber ?? null,
        capacity: dto.capacity,
        description: dto.description ?? null,
        department: isSenior ? (dto.department ?? null) : null,
      },
      include: {
        Teacher: {
          select: {
            user: {
              select: {
                firstName: true,
                lastName: true,
                email: true,
                title: true,
              },
            },
          },
        },
      },
    });

    return {
      message: `${newClass.level}${newClass.section} created successfully`,
      class: newClass,
    };
  }

  async bulkCreateClasses(schoolID: string, dto: BulkCreateClassDto) {
    if (!schoolID) throw new BadRequestException('School ID not provided');

    const school = await this.prisma.school.findUnique({ where: { schoolID } });
    if (!school) throw new NotFoundException('School not found');

    if (!dto.classes || dto.classes.length === 0)
      throw new BadRequestException('No class data provided');

    const results: any[] = [];
    const errors: any[] = [];

    for (const c of dto.classes) {
      try {
        const {
          level,
          section,
          teacherEmail,
          teacherId,
          capacity,
          description,
          classRoomNumber,
          department,
        } = c;

        if (!level || !section)
          throw new Error('Level and section are required');

        // 🔍 Prevent duplicates
        const existing = await this.prisma.class.findUnique({
          where: {
            schoolId_level_section_department: {
              schoolId: school.id,
              level,
              section,
              department: department || '',
            },
          },
        });
        if (existing)
          throw new Error(`Class ${level}${section} already exists`);

        // 🧩 Resolve Teacher
        let resolvedTeacherId: string | null = null;

        if (teacherEmail) {
          const teacher = await this.prisma.teacher.findFirst({
            where: { user: { email: teacherEmail, ...notDeleted() } },
            include: { user: true },
          });

          if (!teacher)
            throw new Error(`No teacher found with email ${teacherEmail}`);

          resolvedTeacherId = teacher.id; // ✅ this matches Class.teacherId foreign key
        } else if (teacherId) {
          const teacher = await this.prisma.teacher.findUnique({
            where: { id: teacherId, ...notDeleted() },
          });

          if (!teacher)
            throw new Error(`Teacher not found for ID: ${teacherId}`);

          resolvedTeacherId = teacher.id;
        }

        const isSenior = ['SS1', 'SS2', 'SS3'].includes(level);

        const createdClass = await this.prisma.class.create({
          data: {
            level,
            section,
            schoolId: school.id,
            capacity: capacity ?? '0',
            description: description ?? '',
            classRoomNumber: classRoomNumber ?? '',
            department: isSenior ? (department ?? '') : '',
            teacherId: resolvedTeacherId, // ✅ must match Teacher.id
          },
        });

        results.push({
          id: createdClass.id,
          level,
          section,
          teacherEmail: teacherEmail ?? null,
          teacherId: resolvedTeacherId,
          status: 'created',
        });
      } catch (error: any) {
        errors.push({
          level: c.level,
          section: c.section,
          error: error.message,
        });
      }
    }

    return {
      message: `${results.length} created, ${errors.length} failed`,
      results,
      errors,
    };
  }

  async getClasses(schoolID: string) {
    const school = await this.prisma.school.findUnique({ where: { schoolID } });
    if (!school) throw new NotFoundException('School not found');

    const classes = await this.prisma.class.findMany({
      where: { schoolId: school.id },
      include: {
        School: { include: { subjects: true } },
        students: true,
        Teacher: {
          include: { user: true },
        },
      },
      orderBy: { level: 'asc' },
    });

    return classes;
  }

  async getClassDetails(schoolID: string, classID: string) {
    const school = await this.prisma.school.findUnique({ where: { schoolID } });
    if (!school) throw new NotFoundException('School not found');

    const classDetails = await this.prisma.class.findUnique({
      where: { id: classID },
      include: {
        Teacher: { include: { user: true } },
        students: { include: { user: true, Class: true } },
        // Students: true,
      },
    });

    if (!classDetails) throw new NotFoundException('Class not found');

    return classDetails;
  }
}
