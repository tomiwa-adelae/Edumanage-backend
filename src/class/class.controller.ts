import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ClassService } from './class.service';
import { CreateClassDto } from './dto/create-class.dto';
import { BulkCreateClassDto } from './dto/bulk-create-class.dto';
import { Role } from 'src/common/enums/role.enum';
import { Roles } from 'src/common/decorators/roles.decorator';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { RolesGuard } from 'src/common/guards/roles.guard';

@Controller('classes')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ClassController {
  constructor(private readonly classService: ClassService) {}

  @Post(':schoolID')
  @Roles(Role.ADMINISTRATOR)
  create(@Param('schoolID') schoolID: string, @Body() dto: CreateClassDto) {
    return this.classService.createClass(schoolID, dto);
  }

  @Post(':schoolID/import')
  @Roles(Role.ADMINISTRATOR)
  bulkImport(
    @Param('schoolID') schoolID: string,
    @Body() dto: BulkCreateClassDto,
  ) {
    return this.classService.bulkCreateClasses(schoolID, dto);
  }

  @Get(':schoolID')
  // @Roles(Role.ADMINISTRATOR)
  getAll(@Param('schoolID') schoolID: string) {
    return this.classService.getClasses(schoolID);
  }

  @Get(':schoolID/:classID')
  @Roles(Role.ADMINISTRATOR)
  getOne(
    @Param('schoolID') schoolID: string,
    @Param('classID') classID: string,
  ) {
    return this.classService.getClassDetails(schoolID, classID);
  }
}
