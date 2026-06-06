import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { SystemRole } from '@prisma/client';

@Injectable()
export class RoleService {
  constructor(private prisma: PrismaService) {}

  async assignRoles(userId: string, schoolId: string, roles: SystemRole[]) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    const school = await this.prisma.school.findUnique({
      where: { id: schoolId },
    });

    if (!user) throw new NotFoundException('User not found');
    if (!school) throw new NotFoundException('School not found');

    // Get existing roles to determine what's being added/removed
    const existingRoles = await this.prisma.userSchoolRole.findMany({
      where: { userId, schoolId },
    });
    const existingRoleNames = existingRoles.map((r) => r.role);

    // Determine which roles are being added and removed
    const rolesToAdd = roles.filter((r) => !existingRoleNames.includes(r));
    const rolesToRemove = existingRoleNames.filter((r) => !roles.includes(r));

    // Remove old roles not in the new selection
    await this.prisma.userSchoolRole.deleteMany({
      where: { userId, schoolId, NOT: { role: { in: roles } } },
    });

    // Add new roles (ignore duplicates)
    for (const role of roles) {
      await this.prisma.userSchoolRole.upsert({
        where: { userId_schoolId_role: { userId, schoolId, role } },
        update: {},
        create: { userId, schoolId, role },
      });
    }

    // Handle role-specific schema additions
    for (const role of rolesToAdd) {
      if (role === 'TEACHER') {
        // Create teacher record if it doesn't exist
        await this.prisma.teacher.upsert({
          where: { userId },
          update: {},
          create: { userId },
        });
      }

      if (role === 'ADMINISTRATOR' || role === 'SCHOOLADMIN') {
        // Create admin record if it doesn't exist
        await this.prisma.admin.upsert({
          where: { userId },
          update: {},
          create: { userId, position: role },
        });
      }
    }

    // Handle role-specific schema removals
    for (const role of rolesToRemove) {
      if (role === 'TEACHER') {
        // Delete teacher record
        const teacher = await this.prisma.teacher.findUnique({
          where: { userId },
        });
        if (teacher) {
          await this.prisma.teacher.delete({ where: { userId } });
        }
      }

      if (role === 'ADMINISTRATOR' || role === 'SCHOOLADMIN') {
        // Delete admin record
        const admin = await this.prisma.admin.findUnique({ where: { userId } });
        if (admin) {
          await this.prisma.admin.delete({ where: { userId } });
        }
      }
    }

    return { message: 'Roles updated successfully' };
  }
}
