import {
  IsEmail,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  IsUrl,
  IsArray,
  ArrayNotEmpty,
  ArrayMinSize,
} from 'class-validator';

export class AssignTeacherDto {
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  type: string;

  @IsString()
  @MinLength(2)
  @MaxLength(100)
  teacher: string;

  @IsOptional()
  @IsString()
  class: string;

  // New: for CLASS branch, list of subject ids to assign to this teacher
  @IsOptional()
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMinSize(1)
  subjects?: string[];
}
