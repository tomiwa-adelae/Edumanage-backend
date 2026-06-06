import {
  IsEmail,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  IsUrl,
} from 'class-validator';

export class CreateSchoolDto {
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(10)
  acronym?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  motto?: string;

  @IsOptional()
  @IsString()
  visionStatement?: string;

  @IsOptional()
  @IsString()
  missionStatement?: string;

  @IsString()
  establishmentYear: string;

  @IsString()
  ownershipType: string;

  @IsString()
  schoolType: string;

  @IsString()
  address: string;

  @IsString()
  city: string;

  @IsString()
  state: string;

  @IsString()
  country: string;

  @IsOptional()
  @IsString()
  postalCode?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsUrl()
  website?: string;

  @IsString()
  @IsOptional()
  primaryPhone: string;

  @IsString()
  @IsOptional()
  alternatePhone: string;

  @IsString()
  @IsOptional()
  currentSession: string;

  @IsString()
  @IsOptional()
  currentTerm: string;

  @IsString()
  @IsOptional()
  termsPerSession: string;

  @IsString()
  @IsOptional()
  academicStartDate: string;

  @IsString()
  @IsOptional()
  academicEndDate: string;

  @IsString()
  @IsOptional()
  gradingSystem: string;

  @IsString()
  @IsOptional()
  passMark: string;

  @IsString()
  @IsOptional()
  schoolRegistrationNumber: string;

  @IsString()
  @IsOptional()
  accreditationBody: string;

  @IsString()
  @IsOptional()
  accreditationNumber: string;
}
