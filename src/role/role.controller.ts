import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
} from '@nestjs/common';
import { RoleService } from './role.service';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { SystemRole } from '@prisma/client';
import { Role } from 'src/common/enums/role.enum';
import { Roles } from 'src/common/decorators/roles.decorator';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { RolesGuard } from 'src/common/guards/roles.guard';

@Controller('roles')
@UseGuards(JwtAuthGuard, RolesGuard)
export class RoleController {
  constructor(private readonly roleService: RoleService) {}

  @Post(':schoolId/assign/:userId')
  @Roles(Role.ADMINISTRATOR)
  async assignRoles(
    @Param('schoolId') schoolId: string,
    @Param('userId') userId: string,
    @Body('roles') roles: SystemRole[],
  ) {
    return this.roleService.assignRoles(userId, schoolId, roles);
  }
}
