import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class UpdateStudentDto {
  @IsString()
  @IsOptional()
  email: string;

  @IsString()
  @IsOptional()
  firstName?: string;

  @IsString()
  @IsOptional()
  lastName?: string;

  @IsString()
  @IsOptional()
  otherName?: string;

  @IsString()
  @IsOptional()
  address?: string;

  @IsString()
  @IsOptional()
  city?: string;

  @IsString()
  @IsOptional()
  state: string;

  @IsString()
  @IsOptional()
  country: string;

  @IsString()
  @IsOptional()
  phoneNumber: string;

  @IsString()
  @IsOptional()
  title: string;

  @IsString()
  @IsOptional()
  dob: string;

  @IsString()
  @IsOptional()
  gender: string;

  @IsString()
  @IsOptional()
  employeeID: string;

  @IsString()
  @IsOptional()
  joinedDate: string;

  @IsString()
  @IsOptional()
  department: string;

  @IsString()
  @IsOptional()
  medicalConditions: string;

  @IsString()
  @IsOptional()
  image: string;

  @IsString()
  @IsOptional()
  candidateNumber: string;

  @IsString()
  @IsOptional()
  examScore: string;

  @IsString()
  @IsOptional()
  previousSchool: string;

  @IsString()
  @IsOptional()
  level: string;

  @IsString()
  @IsOptional()
  parentFirstName: string;

  @IsString()
  @IsOptional()
  parentLastName: string;

  @IsString()
  @IsOptional()
  parentEmail: string;

  @IsString()
  @IsOptional()
  parentPhoneNumber: string;

  @IsString()
  @IsOptional()
  parentRelationship: string;

  @IsString()
  @IsOptional()
  rejectionReason: string;

  @IsString()
  @IsOptional()
  classId: string;
}
