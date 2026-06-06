import {
  IsArray,
  IsBoolean,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ArrayNotEmpty,
} from 'class-validator';
import { Transform as ClassTransform } from 'class-transformer';

export class CreateSubjectDto {
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name: string;

  @IsString()
  @IsOptional() // ✅ Make optional so SS validation happens only on frontend
  department: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  hoursPerWeek: string;

  @IsString()
  passScore: string;

  @IsBoolean()
  @IsOptional()
  isCore?: boolean;

  // ✅ Transform comma-separated strings into an array automatically
  @IsArray()
  @ArrayNotEmpty()
  @ClassTransform(({ value }) =>
    typeof value === 'string'
      ? value
          .split(',')
          .map((v) => v.trim())
          .filter(Boolean)
      : Array.isArray(value)
        ? value
        : [],
  )
  classes: string[];
}
