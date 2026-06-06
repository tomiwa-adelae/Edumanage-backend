import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateSubjectDto } from './dto/create-subject.dto';
import { UpdateSubjectDto } from './dto/update-subject.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { BulkCreateSubjectDto } from './dto/bulk-create-subject.dto';

@Injectable()
export class SubjectService {
  constructor(private prisma: PrismaService) {}

  async createSubject(schoolID: string, createSubjectDto: CreateSubjectDto) {
    if (!schoolID) throw new ConflictException('School ID is required');

    const school = await this.prisma.school.findUnique({ where: { schoolID } });

    if (!school) throw new NotFoundException('Oops! School not found');

    const existingSubject = await this.prisma.subject.findUnique({
      where: {
        schoolId_name_department: {
          schoolId: school.id,
          name: createSubjectDto.name,
          department: createSubjectDto.department,
        },
      },
    });

    if (existingSubject)
      throw new ConflictException(
        'Oops! Subject already existing for that department',
      );

    const newSubject = await this.prisma.subject.create({
      data: {
        name: createSubjectDto.name,
        classes: createSubjectDto.classes,
        department: createSubjectDto.department.toUpperCase() || 'GENERAL',
        description: createSubjectDto.description,
        schoolId: school.id,
        passScore: createSubjectDto.passScore,
        isCore: createSubjectDto.isCore,
        hoursPerWeek: createSubjectDto.hoursPerWeek,
      },
    });

    return {
      message: `${newSubject.name} successfully created!`,
    };
  }

  async importSubjects(schoolID: string, importDto: BulkCreateSubjectDto) {
    const school = await this.prisma.school.findUnique({ where: { schoolID } });
    if (!school) throw new NotFoundException('School not found');

    const results: any[] = [];
    const errors: any[] = [];

    for (const sub of importDto.subjects) {
      try {
        const exists = await this.prisma.subject.findUnique({
          where: {
            schoolId_name_department: {
              schoolId: school.id,
              name: sub.name.trim(),
              department: sub.department,
            },
          },
        });

        if (exists)
          throw new ConflictException(`Subject ${sub.name} already exists`);

        const newSub = await this.prisma.subject.create({
          data: {
            name: sub.name.trim(),
            department: sub.department?.trim().toUpperCase() || 'GENERAL',
            description: sub.description?.trim() || '',
            hoursPerWeek: sub.hoursPerWeek,
            passScore: sub.passScore,
            classes: Array.isArray(sub.classes)
              ? sub.classes
              : String(sub.classes)
                  .split(',')
                  .map((c) => c.trim())
                  .filter(Boolean),
            isCore: !!sub.isCore,
            schoolId: school.id,
          },
        });

        results.push(newSub);
      } catch (err: any) {
        errors.push({
          name: sub.name,
          department: sub.department,
          error: err.message,
        });
      }
    }

    return {
      message: `${results.length} created, ${errors.length} failed`,
      results,
      errors,
    };
  }

  async getSubjects(schoolID: string) {
    if (!schoolID) throw new ConflictException('ID not found');

    const school = await this.prisma.school.findUnique({ where: { schoolID } });

    if (!school) throw new NotFoundException('Oops! School not found');

    const subjects = await this.prisma.subject.findMany({
      where: { schoolId: school.id },
      orderBy: {
        name: 'asc',
      },
    });

    return subjects;
  }
}
