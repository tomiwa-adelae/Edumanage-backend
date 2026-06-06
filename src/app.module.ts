import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaService } from './prisma/prisma.service';
import { AuthModule } from './auth/auth.module';
import { ConfigModule } from './config/config.module';
import { SchoolModule } from './school/school.module';
import { StudentModule } from './student/student.module';
import { ClassModule } from './class/class.module';
import { SubjectModule } from './subject/subject.module';
import { SchemaModule } from './schema/schema.module';
import { UploadModule } from './upload/upload.module';
import { TeacherModule } from './teacher/teacher.module';
import { AttendanceModule } from './attendance/attendance.module';
import { AssignmentModule } from './assignment/assignment.module';
import { AssignmentSubmissionModule } from './assignment-submission/assignment-submission.module';
import { ParentModule } from './parent/parent.module';
import { RoleModule } from './role/role.module';

@Module({
  imports: [
    AuthModule,
    ConfigModule,
    SchoolModule,
    StudentModule,
    ClassModule,
    SubjectModule,
    SchemaModule,
    UploadModule,
    TeacherModule,
    AttendanceModule,
    AssignmentModule,
    AssignmentSubmissionModule,
    ParentModule,
    RoleModule,
  ],
  controllers: [AppController],
  providers: [AppService, PrismaService],
})
export class AppModule {}
