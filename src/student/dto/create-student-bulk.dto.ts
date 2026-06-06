import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsArray,
  ValidateNested,
  ArrayMinSize,
} from 'class-validator';
import { Type } from 'class-transformer';

// For bulk import - uses classLevel and classSection
export class CreateStudentBulkItemDto {
  @IsString()
  @IsNotEmpty()
  firstName: string;

  @IsString()
  @IsNotEmpty()
  lastName: string;

  @IsString()
  @IsNotEmpty()
  otherName: string;

  @IsString()
  @IsNotEmpty()
  candidateNumber: string;

  @IsString()
  @IsEmail({}, { message: 'Please provide a valid email address' })
  email: string;

  @IsString()
  @IsOptional()
  phoneNumber?: string;

  @IsString()
  @IsOptional()
  address?: string;

  @IsString()
  @IsOptional()
  city?: string;

  @IsString()
  @IsOptional()
  state?: string;

  @IsString()
  @IsOptional()
  country?: string;

  @IsString()
  @IsOptional()
  parentFirstName?: string;

  @IsString()
  @IsOptional()
  parentLastName?: string;

  @IsString()
  @IsOptional()
  parentEmail?: string;

  @IsString()
  @IsOptional()
  parentPhoneNumber?: string;

  @IsString()
  @IsOptional()
  parentRelationship?: string;

  @IsString()
  @IsOptional()
  gender?: string;

  @IsString()
  @IsOptional()
  medicalConditions?: string;

  @IsOptional()
  @IsString()
  dob?: string;

  @IsOptional()
  @IsString()
  LGA?: string;

  @IsOptional()
  @IsString()
  previousSchool?: string;

  @IsString()
  @IsOptional()
  examScore?: string;

  // For bulk import - use level and section
  @IsString()
  @IsNotEmpty()
  classLevel: string;

  @IsString()
  @IsNotEmpty()
  classSection: string;
}

export class CreateStudentBulkDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateStudentBulkItemDto)
  @ArrayMinSize(1, { message: 'students must contain at least 1 element' })
  students: CreateStudentBulkItemDto[];
}
