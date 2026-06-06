import {
  IsEmail,
  IsNotEmpty,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class RegisterSuperAdminDto {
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
  @MaxLength(100, { message: 'First name must not exceed 10- character' })
  firstName: string;

  @IsString()
  @MaxLength(100, { message: 'Last name must not exceed 10- character' })
  lastName: string;
}
