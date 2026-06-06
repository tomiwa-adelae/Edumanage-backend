import { IsNumber, IsOptional, IsString, IsUUID } from 'class-validator';

export class CreateClassDto {
  @IsString()
  level: string;

  @IsString()
  section: string;

  @IsOptional()
  @IsString()
  teacherId?: string;

  @IsOptional()
  @IsString()
  teacherEmail?: string;

  @IsOptional()
  @IsString()
  department?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  classRoomNumber?: string;

  @IsString()
  capacity: string;
}
