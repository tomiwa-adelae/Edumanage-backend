import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateStudentDto {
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
  phoneNumber: string;

  @IsString()
  @IsOptional()
  address: string;

  @IsString()
  @IsOptional()
  city: string;

  @IsString()
  @IsOptional()
  state: string;

  @IsString()
  @IsOptional()
  country: string;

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
  gender?: string;

  @IsString()
  @IsOptional()
  medicalConditions?: string;

  @IsOptional()
  @IsString()
  dob?: string;

  @IsString()
  @IsOptional()
  examScore?: string;

  @IsString()
  @IsNotEmpty()
  classId: string;

  @IsOptional()
  @IsString()
  previousSchool?: string;

  @IsOptional()
  @IsString()
  department?: string;
}
