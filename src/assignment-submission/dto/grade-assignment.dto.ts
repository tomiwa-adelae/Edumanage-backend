import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class GradeAssignmentDto {
  @IsNotEmpty()
  submissionId: string;

  @IsNumber()
  @Min(0)
  grade: number;

  @IsString()
  @IsOptional()
  feedback?: string;

  @IsNotEmpty()
  gradedById: string; // teacher.userId
}
