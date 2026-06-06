import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { authenticator } from 'otplib';
import * as QRCode from 'qrcode';
import * as crypto from 'crypto';

@Injectable()
export class TwoFactorService {
  constructor(private prisma: PrismaService) {
    // Configure TOTP settings
    authenticator.options = {
      window: 1, // Allow 1 step before/after for time drift
      step: 30, // 30 second time step
    };
  }

  /**
   * Generate 2FA secret and QR code for user
   */
  async generateTwoFactorSecret(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { email: true, twoFactorEnabled: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.twoFactorEnabled) {
      throw new BadRequestException('2FA is already enabled for this user');
    }

    // Generate secret
    const secret = authenticator.generateSecret();

    // Generate OTP Auth URL
    const otpauthUrl = authenticator.keyuri(
      user.email,
      'EduManage School',
      secret,
    );

    // Generate QR code
    const qrCodeDataURL = await QRCode.toDataURL(otpauthUrl);

    return {
      secret,
      qrCode: qrCodeDataURL,
      otpauthUrl,
    };
  }

  /**
   * Enable 2FA for user after verifying setup token
   */
  async enableTwoFactor(
    userId: string,
    secret: string,
    token: string,
  ): Promise<{ backupCodes: string[] }> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.twoFactorEnabled) {
      throw new BadRequestException('2FA is already enabled');
    }

    // Verify the token
    const isValid = authenticator.verify({
      token,
      secret,
    });

    if (!isValid) {
      throw new BadRequestException('Invalid verification code');
    }

    // Generate backup codes
    const backupCodes = this.generateBackupCodes();

    // Hash backup codes before storing
    const hashedBackupCodes = backupCodes.map((code) =>
      crypto.createHash('sha256').update(code).digest('hex'),
    );

    // Enable 2FA
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        twoFactorEnabled: true,
        twoFactorSecret: secret,
        twoFactorBackupCodes: hashedBackupCodes,
      },
    });

    return { backupCodes };
  }

  /**
   * Verify 2FA token during login
   */
  async verifyTwoFactorToken(userId: string, token: string): Promise<boolean> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        twoFactorEnabled: true,
        twoFactorSecret: true,
        twoFactorBackupCodes: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (!user.twoFactorEnabled || !user.twoFactorSecret) {
      throw new BadRequestException('2FA is not enabled for this user');
    }

    // Try normal TOTP verification first
    const isValidToken = authenticator.verify({
      token,
      secret: user.twoFactorSecret,
    });

    if (isValidToken) {
      return true;
    }

    // Check if it's a backup code
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const backupCodeIndex = user.twoFactorBackupCodes.indexOf(hashedToken);

    if (backupCodeIndex !== -1) {
      // Remove used backup code
      const updatedBackupCodes = user.twoFactorBackupCodes.filter(
        (_, index) => index !== backupCodeIndex,
      );

      await this.prisma.user.update({
        where: { id: userId },
        data: {
          twoFactorBackupCodes: updatedBackupCodes,
        },
      });

      return true;
    }

    throw new UnauthorizedException('Invalid 2FA code');
  }

  /**
   * Disable 2FA for user
   */
  async disableTwoFactor(userId: string, password: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { twoFactorEnabled: true, password: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (!user.twoFactorEnabled) {
      throw new BadRequestException('2FA is not enabled');
    }

    // Verify password before disabling (security measure)
    const bcrypt = require('bcryptjs');
    const isValidPassword = await bcrypt.compare(password, user.password);

    if (!isValidPassword) {
      throw new UnauthorizedException('Invalid password');
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        twoFactorEnabled: false,
        twoFactorSecret: null,
        twoFactorBackupCodes: [],
      },
    });

    return { message: '2FA disabled successfully' };
  }

  /**
   * Generate new backup codes
   */
  async generateNewBackupCodes(
    userId: string,
  ): Promise<{ backupCodes: string[] }> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { twoFactorEnabled: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (!user.twoFactorEnabled) {
      throw new BadRequestException('2FA is not enabled');
    }

    const backupCodes = this.generateBackupCodes();
    const hashedBackupCodes = backupCodes.map((code) =>
      crypto.createHash('sha256').update(code).digest('hex'),
    );

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        twoFactorBackupCodes: hashedBackupCodes,
      },
    });

    return { backupCodes };
  }

  /**
   * Enforce 2FA for entire school
   */
  async enforceTwoFactorForSchool(schoolId: string, adminUserId: string) {
    const school = await this.prisma.school.findUnique({
      where: { id: schoolId },
    });

    if (!school) {
      throw new NotFoundException('School not found');
    }

    await this.prisma.school.update({
      where: { id: schoolId },
      data: {
        twoFactorRequired: true,
        twoFactorEnforcedAt: new Date(),
        twoFactorEnforcedBy: adminUserId,
      },
    });

    return {
      message: '2FA enforcement enabled for school',
      enforcedAt: new Date(),
    };
  }

  /**
   * Remove 2FA enforcement for school
   */
  async removeTwoFactorEnforcement(schoolId: string) {
    const school = await this.prisma.school.findUnique({
      where: { id: schoolId },
    });

    if (!school) {
      throw new NotFoundException('School not found');
    }

    await this.prisma.school.update({
      where: { id: schoolId },
      data: {
        twoFactorRequired: false,
        twoFactorEnforcedAt: null,
        twoFactorEnforcedBy: null,
      },
    });

    return { message: '2FA enforcement removed for school' };
  }

  /**
   * Check if 2FA is required for user's school
   */
  async isTwoFactorRequired(userId: string): Promise<{
    required: boolean;
    enabled: boolean;
    schoolName?: string;
  }> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        twoFactorEnabled: true,
        schoolId: true,
        school: {
          select: {
            twoFactorRequired: true,
            name: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const schoolRequires2FA = user.school?.twoFactorRequired || false;

    return {
      required: schoolRequires2FA,
      enabled: user.twoFactorEnabled,
      schoolName: user.school?.name,
    };
  }

  /**
   * Get 2FA status for user
   */
  async getTwoFactorStatus(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        twoFactorEnabled: true,
        twoFactorBackupCodes: true,
        schoolId: true,
        school: {
          select: {
            twoFactorRequired: true,
            twoFactorEnforcedAt: true,
            name: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return {
      enabled: user.twoFactorEnabled,
      backupCodesCount: user.twoFactorBackupCodes?.length || 0,
      schoolRequires2FA: user.school?.twoFactorRequired || false,
      schoolName: user.school?.name,
      enforcedAt: user.school?.twoFactorEnforcedAt,
    };
  }

  /**
   * Helper: Generate backup codes
   */
  // private generateBackupCodes(count = 10): string[] {
  //   const codes: string[] = [];
  //   for (let i = 0; i < count; i++) {
  //     // Generate 8-character alphanumeric code
  //     const code = crypto
  //       .randomBytes(4)
  //       .toString('hex')
  //       .toUpperCase()
  //       .match(/.{1,4}/g)
  //       .join('-');
  //     codes.push(code);
  //   }
  //   return codes;
  // }

  private generateBackupCodes(count = 10): string[] {
    const codes: string[] = [];

    for (let i = 0; i < count; i++) {
      const hex = crypto.randomBytes(4).toString('hex').toUpperCase();
      const parts = hex.match(/.{1,4}/g) ?? [hex];
      codes.push(parts.join('-'));
    }

    return codes;
  }
}
