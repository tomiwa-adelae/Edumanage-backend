import { Module } from '@nestjs/common';
import { SchoolService } from './school.service';
import { SchoolController } from './school.controller';
import { PrismaService } from 'src/prisma/prisma.service';
import { AuthService } from 'src/auth/auth.service';
import { AuthModule } from 'src/auth/auth.module';

@Module({
  imports: [AuthModule], // ✅ This gives access to AuthService
  controllers: [SchoolController],
  providers: [SchoolService, PrismaService, AuthService],
  exports: [SchoolService],
})
export class SchoolModule {}
