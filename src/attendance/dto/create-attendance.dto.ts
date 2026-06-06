import { IsString, IsEnum, IsDateString } from 'class-validator';
import { AttendanceStatus } from '@prisma/client';

export class CreateAttendanceDto {
  @IsString()
  studentId: string;

  @IsString()
  classId: string;

  @IsString()
  schoolId: string;

  @IsEnum(AttendanceStatus)
  status: AttendanceStatus;

  @IsDateString()
  date: string;

  @IsString()
  markedById?: string;
}
