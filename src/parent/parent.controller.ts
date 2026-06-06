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
import { ParentService } from './parent.service';
import { CreateParentDto } from './dto/create-parent.dto';
import { UpdateParentDto } from './dto/update-parent.dto';
import { Role } from 'src/common/enums/role.enum';
import { Roles } from 'src/common/decorators/roles.decorator';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { RolesGuard } from 'src/common/guards/roles.guard';

@Controller('parents')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ParentController {
  constructor(private readonly parentService: ParentService) {}

  @Get('/:schoolId/children/:parentId')
  @Roles(Role.PARENT)
  getMyChildren(@Param('parentId') parentId: string) {
    return this.parentService.getMyChildren(parentId);
  }

  @Get('/:schoolId/children/:parentId/:childId')
  @Roles(Role.PARENT)
  getMyChild(
    @Param('parentId') parentId: string,
    @Param('childId') childId: string,
  ) {
    return this.parentService.getMyChild(parentId, childId);
  }

  @Get('/:schoolId/children/:parentId/:childId/assignments')
  @Roles(Role.PARENT)
  getMyChildAssignments(
    @Param('parentId') parentId: string,
    @Param('childId') childId: string,
  ) {
    return this.parentService.getMyChildAssignments(parentId, childId);
  }

  @Get('/:schoolId/children/:parentId/:childId/attendances')
  @Roles(Role.PARENT)
  getMyChildAttendances(
    @Param('parentId') parentId: string,
    @Param('childId') childId: string,
  ) {
    return this.parentService.getMyChildAttendances(parentId, childId);
  }
}
