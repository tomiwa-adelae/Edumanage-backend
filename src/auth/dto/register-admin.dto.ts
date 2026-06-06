import {
  IsEmail,
  IsNotEmpty,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class RegisterAdminDto {
  @IsString()
  @IsEmail({}, { message: 'Please provide a valid email address' })
  @IsNotEmpty()
  email: string;

  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters long' })
  @MaxLength(50, { message: 'Password must not exceed 50 characters' })
  password: string;

  @IsString()
  confirmPassword: string;

  @IsString()
  @MinLength(2, { message: 'First name must be at least 2 characters' })
  @MaxLength(100, { message: 'First name must not exceed 100 character' })
  firstName: string;

  @IsString()
  @MinLength(2, { message: 'Last name must be at least 2 characters' })
  @MaxLength(100, { message: 'Last name must not exceed 100 characters' })
  lastName: string;

  @IsString()
  @MinLength(2, { message: 'School name must be at least 2 characters' })
  @MaxLength(100, { message: 'School name must not exceed 100 characters' })
  name: string;

  @IsString()
  @MinLength(2, { message: 'School type must be at least 2 characters' })
  @MaxLength(100, { message: 'School type must not exceed 100 characters' })
  schoolType: string;

  @IsString()
  @MinLength(2, { message: 'Address must be at least 2 characters' })
  @MaxLength(100, { message: 'Address must not exceed 100 characters' })
  address: string;

  @IsString()
  @MinLength(2, { message: 'City must be at least 2 characters' })
  @MaxLength(100, { message: 'City must not exceed 100 characters' })
  city: string;

  @IsString()
  @MinLength(2, { message: 'State must be at least 2 characters' })
  @MaxLength(100, { message: 'State must not exceed 100 characters' })
  state: string;

  @IsString()
  @MinLength(2, { message: 'Country must be at least 2 characters' })
  @MaxLength(100, { message: 'Country must not exceed 100 characters' })
  country: string;

  @IsString()
  @MinLength(2, { message: 'Year of establishment must be selected' })
  establishmentYear: string;

  @IsString()
  @MinLength(2, { message: 'Ownership type must be selected' })
  ownershipType: string;

  @IsString()
  @MinLength(2, { message: 'Phone number must be valid' })
  phoneNumber: string;

  @IsString()
  @MinLength(2, { message: 'Role must be selected' })
  role: string;
}
