import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { JwtService } from '@nestjs/jwt';
import { plainToClass } from 'class-transformer';
import Mailjet from 'node-mailjet';
import slugify from 'slugify';
import { UserResponseDto } from './dto/user-response.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { RegisterAdminDto } from './dto/register-admin.dto';
import { ConfirmSchoolEmail } from 'src/emails/confirm-school-email';
import { RegisterSuperAdminDto } from './dto/register-super-admin.dto';
import { UpdateUserProfileDto } from './dto/update-user-profile.dto';
import { notDeleted } from 'src/utils/prismaFilters';
import { TwoFactorService } from './two-factor.service';

const mailjet = Mailjet.apiConnect(
  process.env.MAILJET_API_PUBLIC_KEY!,
  process.env.MAILJET_API_PRIVATE_KEY!,
);

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  user: UserResponseDto;
  requiresTwoFactor?: boolean;
  tempToken?: string;
}

export interface JwtPayload {
  sub: string;
  email: string;
  isTwoFactorAuthenticated?: boolean;
}

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private twoFactorService: TwoFactorService,
  ) {}

  getAcronym(name?: string) {
    if (!name) return 'EMS';

    const words = name.trim().split(/\s+/);
    return words
      .slice(0, 3)
      .map((word) => word[0]?.toUpperCase())
      .join('');
  }

  generatePrefix(length = 4): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  getCookieOptions() {
    const isProd = process.env.NODE_ENV === 'production';

    return {
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? ('none' as const) : ('lax' as const),
      domain: process.env.COOKIE_DOMAIN || undefined,
      path: '/',
    };
  }

  generateAccessToken(payload: JwtPayload): string {
    return this.jwtService.sign(payload, {
      secret: process.env.JWT_SECRET,
      expiresIn: '15m',
    });
  }

  generateRefreshToken(payload: JwtPayload): string {
    return this.jwtService.sign(payload, {
      secret: process.env.JWT_REFRESH_SECRET,
      expiresIn: '7d',
    });
  }

  async hashRefreshToken(refreshToken: string): Promise<string> {
    return bcrypt.hash(refreshToken, 10);
  }

  async validateAdmin(email: string, password: string): Promise<any> {
    const user = await this.prisma.user.findUnique({
      where: { email, ...notDeleted() },
    });

    if (!user) return null;
    if (!user.password)
      throw new UnauthorizedException(
        'This account uses google sign-in. Please use "Continue with Google" button',
      );

    if (await bcrypt.compare(password, user.password)) {
      const { password, refreshToken, ...result } = user;

      return result;
    }

    return null;
  }

  async login(user: any) {
    // Check if user has 2FA enabled or if school requires 2FA
    const twoFactorStatus = await this.twoFactorService.isTwoFactorRequired(
      user.id,
    );

    // If 2FA is required but not verified yet, return temp token
    if (twoFactorStatus.required || user.twoFactorEnabled) {
      const tempPayload: JwtPayload = {
        email: user.email,
        sub: user.id,
        isTwoFactorAuthenticated: false,
      };

      const tempToken = this.jwtService.sign(tempPayload, {
        secret: process.env.JWT_SECRET,
        expiresIn: '10m', // Temp token valid for 10 minutes
      });

      return {
        requiresTwoFactor: true,
        tempToken,
        access_token: '',
        refresh_token: '',
        user: plainToClass(UserResponseDto, user, {
          excludeExtraneousValues: true,
        }),
      };
    }

    // Normal login flow (no 2FA required)
    const payload: JwtPayload = {
      email: user.email,
      sub: user.id,
      isTwoFactorAuthenticated: false,
    };

    const accessToken = this.generateAccessToken(payload);
    const refreshToken = this.generateRefreshToken(payload);

    const updatedUser = await this.prisma.user.update({
      where: { id: user.id },
      data: { refreshToken },
      include: {
        schoolRoles: true,
        Student: {
          include: {
            Class: true,
            ParentStudentLink: {
              select: {
                relation: true,
                parent: {
                  select: {
                    user: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    return {
      access_token: accessToken,
      refresh_token: refreshToken,
      user: plainToClass(UserResponseDto, updatedUser, {
        excludeExtraneousValues: true,
      }),
    };
  }

  async verifyTwoFactorAndLogin(userId: string, token: string) {
    // Verify the 2FA token
    const isValid = await this.twoFactorService.verifyTwoFactorToken(
      userId,
      token,
    );

    if (!isValid) {
      throw new UnauthorizedException('Invalid two-factor authentication code');
    }

    // Generate full auth tokens
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        schoolRoles: true,
        Student: {
          include: {
            Class: true,
            ParentStudentLink: {
              select: {
                relation: true,
                parent: {
                  select: {
                    user: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const payload: JwtPayload = {
      email: user.email,
      sub: user.id,
      isTwoFactorAuthenticated: true,
    };

    const accessToken = this.generateAccessToken(payload);
    const refreshToken = this.generateRefreshToken(payload);

    await this.prisma.user.update({
      where: { id: user.id },
      data: { refreshToken },
    });

    return {
      access_token: accessToken,
      refresh_token: refreshToken,
      user: plainToClass(UserResponseDto, user, {
        excludeExtraneousValues: true,
      }),
    };
  }

  async registerAdmin(registerAdminDto: RegisterAdminDto) {
    if (registerAdminDto.password !== registerAdminDto.confirmPassword)
      throw new ConflictException('Password do not match');

    const existingAdmin = await this.prisma.user.findUnique({
      where: { email: registerAdminDto.email },
    });

    if (existingAdmin) throw new ConflictException('Admin already exists');

    const hashedPassword = await bcrypt.hash(registerAdminDto.password, 10);

    const year = new Date().getFullYear();
    let suffix = this.getAcronym(registerAdminDto.name);
    let prefix = this.generatePrefix();
    let schoolID = `${suffix.toUpperCase()}-${year}-${prefix}`;

    let existing = await this.prisma.school.findUnique({
      where: {
        schoolID,
      },
    });

    while (existing) {
      suffix = this.getAcronym(registerAdminDto.name);
      prefix = this.generatePrefix();
      schoolID = `${suffix.toUpperCase()}-${year}-${prefix}`;

      existing = await this.prisma.school.findUnique({
        where: {
          schoolID,
        },
      });
    }

    let baseUsername = slugify(
      `${registerAdminDto.firstName} ${registerAdminDto.lastName}`,
    );
    let username = baseUsername;
    let counter = 1;

    while (await this.prisma.user.findUnique({ where: { username } })) {
      // Append a number if username exists
      username = `${baseUsername}-${counter}`;
      counter++;
    }

    const admin = await this.prisma.user.create({
      data: {
        firstName: registerAdminDto.firstName,
        lastName: registerAdminDto.lastName,
        email: registerAdminDto.email,
        password: hashedPassword,
        role: registerAdminDto.role,
        username,
      },
    });

    await this.prisma.admin.create({
      data: {
        userId: admin.id,
      },
    });

    const school = await this.prisma.school.create({
      data: {
        name: registerAdminDto.name,
        establishmentYear: registerAdminDto.establishmentYear,
        schoolType: registerAdminDto.schoolType,
        ownershipType: registerAdminDto.ownershipType,
        address: registerAdminDto.address,
        city: registerAdminDto.city,
        state: registerAdminDto.state,
        country: registerAdminDto.country,
        primaryPhone: registerAdminDto.phoneNumber,
        ownerId: admin.id,
        acronym: suffix.toUpperCase(),
        schoolID,
      },
    });

    const updatedUser = await this.prisma.user.update({
      where: { id: admin.id },
      data: { schoolId: school.id },
    });

    await mailjet.post('send', { version: 'v3.1' }).request({
      Messages: [
        {
          From: {
            Email: process.env.SENDER_EMAIL_ADDRESS,
            Name: 'EduManage School Management',
          },
          To: [{ Email: admin.email, Name: admin.firstName }],
          Subject: `Confirm your school registration`,
          HTMLPart: ConfirmSchoolEmail({
            adminName: admin.firstName,
            schoolName: school.name,
          }),
        },
      ],
    });

    const { password, refreshToken, ...result } = updatedUser;

    return this.login(result);
  }

  async registerSuperAdmin(registerSuperAdminDto: RegisterSuperAdminDto) {
    if (
      registerSuperAdminDto.password !== registerSuperAdminDto.confirmPassword
    )
      throw new ConflictException('Password do not match');

    const existingAdmin = await this.prisma.user.findUnique({
      where: { email: registerSuperAdminDto.email },
    });

    if (existingAdmin) throw new ConflictException('Admin already exists');

    const hashedPassword = await bcrypt.hash(
      registerSuperAdminDto.password,
      10,
    );

    const username = slugify(
      `${registerSuperAdminDto.firstName} ${registerSuperAdminDto.lastName}`,
    );

    const admin = await this.prisma.user.create({
      data: {
        firstName: registerSuperAdminDto.firstName,
        lastName: registerSuperAdminDto.lastName,
        email: registerSuperAdminDto.email,
        password: hashedPassword,
        role: 'SUPER_ADMIN',
        username,
      },
    });

    const { password, refreshToken, ...result } = admin;

    return this.login(result);
  }

  async findUserById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id, ...notDeleted() },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        createdAt: true,
        updatedAt: true,
        schoolRoles: true,
        role: true,
        school: {
          select: {
            name: true,
            id: true,
          },
        },
      },
    });

    if (!user) throw new ConflictException('Oops! User not found');

    return user;
  }

  async logout(refreshToken: string) {
    const users = await this.prisma.user.findMany({
      where: {},
      select: { id: true, refreshToken: true },
    });

    for (const user of users) {
      if (user.refreshToken && refreshToken === user.refreshToken) {
        await this.prisma.user.update({
          where: { id: user.id },
          data: { refreshToken: null },
        });
      }
    }

    return { message: 'User logged out' };
  }

  async refreshTokens(refreshToken: string) {
    const users = await this.prisma.user.findMany({
      where: { refreshToken: { not: null } },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        refreshToken: true,
      },
    });

    for (const user of users) {
      // const match =
      //   user.refreshToken &&
      //   (await bcrypt.compare(refreshToken, user.refreshToken));
      const match = user.refreshToken === refreshToken;

      if (match) {
        // valid refresh token
        const accessToken = this.jwtService.sign(
          { sub: user.id },
          { expiresIn: '15m' },
        );
        const newRefreshToken = this.jwtService.sign(
          { sub: user.id },
          { expiresIn: '7d' },
        );

        const hashedRefresh = await bcrypt.hash(newRefreshToken, 10);
        await this.prisma.user.update({
          where: { id: user.id },
          data: { refreshToken: hashedRefresh },
        });

        return { accessToken, newRefreshToken, user };
      } else {
      }
    }
    return null;
  }

  async sendPasswordResetOTP(email: string) {
    const user = await this.prisma.user.findUnique({
      where: { email, ...notDeleted() },
    });

    if (!user) throw new NotFoundException('No account with that email');

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiry = new Date(Date.now() + 10 * 60 * 1000);

    const hashedOTP = await bcrypt.hash(otp, 10);

    await this.prisma.user.update({
      where: { email },
      data: { resetOTP: hashedOTP, resetOTPExpiry: expiry },
    });

    await mailjet.post('send', { version: 'v3.1' }).request({
      Messages: [
        {
          From: {
            Email: process.env.SENDER_EMAIL_ADDRESS,
            Name: 'Lagelu Grammar School',
          },
          To: [{ Email: email, Name: user.firstName }],
          Subject: `Password Reset Code`,
          HTMLPart: `<p>Hello ${user.firstName},</p>
       <p>Your password reset code is:</p>
       <h2>${otp}</h2>
       <p>This code will expire in 10 minutes.</p>`,
        },
      ],
    });

    return { message: 'Password reset OTP sent to your email' };
  }

  async verifyCode(otp: string, email: string) {
    const user = await this.prisma.user.findUnique({
      where: { email, ...notDeleted() },
    });

    if (!user) throw new NotFoundException('No account with that email');

    if (!user.resetOTP)
      throw new UnauthorizedException('Invalid or expired OTP');

    if (user.resetOTPExpiry! < new Date())
      throw new UnauthorizedException('OTP has expired');

    const isValid = await bcrypt.compare(otp, user.resetOTP);
    if (!isValid) throw new UnauthorizedException('Invalid OTP');

    return { message: 'OTP verification successful' };
  }

  async setNewPassword({
    email,
    otp,
    newPassword,
    confirmPassword,
  }: {
    email: string;
    otp: string;
    newPassword: string;
    confirmPassword: string;
  }) {
    if (newPassword !== confirmPassword)
      throw new BadRequestException('Passwords do not match');

    const user = await this.prisma.user.findUnique({
      where: { email, ...notDeleted() },
    });

    if (!user) throw new NotFoundException('No account with that email');

    if (!user.resetOTP)
      throw new UnauthorizedException('Invalid or expired OTP');

    if (user.resetOTPExpiry! < new Date())
      throw new UnauthorizedException('OTP has expired');

    const isValid = await bcrypt.compare(otp, user.resetOTP);
    if (!isValid) throw new UnauthorizedException('Invalid OTP');

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await this.prisma.user.update({
      where: { email },
      data: { password: hashedPassword, resetOTP: null, resetOTPExpiry: null },
    });

    return { message: 'Password reset successfully.' };
  }

  async updateProfile(id: string, updateUserProfileDto: UpdateUserProfileDto) {
    if (!id) throw new ConflictException('ID is required');

    const user = await this.prisma.user.update({
      where: { id, ...notDeleted() },
      data: {
        ...updateUserProfileDto,
      },
      include: { school: true },
    });

    return { message: 'Profile successfully updated', user };
  }
}
