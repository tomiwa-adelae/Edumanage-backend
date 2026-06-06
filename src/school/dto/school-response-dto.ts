import { Expose } from 'class-transformer';

export class SchoolResponseDto {
  @Expose()
  id: string;

  @Expose()
  name: string;

  @Expose()
  acronym?: string;

  @Expose()
  motto?: string;

  @Expose()
  visionStatement?: string;

  @Expose()
  missionStatement?: string;

  @Expose()
  establishmentYear?: string;

  @Expose()
  logo?: string;

  @Expose()
  schoolType?: string;

  @Expose()
  ownershipType?: string;

  @Expose()
  address?: string;

  @Expose()
  city?: string;

  @Expose()
  state?: string;

  @Expose()
  country?: string;

  @Expose()
  primaryPhone?: string;

  @Expose()
  alternatePhone?: string;

  @Expose()
  email?: string;

  @Expose()
  website?: string;

  @Expose()
  currentSession?: string;

  @Expose()
  currentTerm?: string;

  @Expose()
  termsPerSession?: string;

  @Expose()
  academicStartDate?: string;

  @Expose()
  academicEndDate?: string;

  @Expose()
  gradingSystem?: string;

  @Expose()
  passMark?: string;

  @Expose()
  schoolRegistrationNumber?: string;

  @Expose()
  accreditationBody?: string;

  @Expose()
  accreditationNumber?: string;

  @Expose()
  createdAt: string;

  @Expose()
  updatedAt: string;

  @Expose()
  schoolID: string;
}
