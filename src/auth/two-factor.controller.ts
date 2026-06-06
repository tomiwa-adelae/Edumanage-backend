import {
  Controller,
  Post,
  Get,
  Delete,
  Body,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
  Param,
} from '@nestjs/common';
import { TwoFactorService } from './two-factor.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';

@Controller('auth/2fa')
@UseGuards(JwtAuthGuard)
export class TwoFactorController {
  constructor(private twoFactorService: TwoFactorService) {}

  /**
   * Generate 2FA QR code for user to scan
   * GET /auth/2fa/generate
   */
  @Get('generate')
  async generateQRCode(@Request() req) {
    const userId = req.user.id;
    return this.twoFactorService.generateTwoFactorSecret(userId);
  }

  /**
   * Enable 2FA after user scans QR and provides verification code
   * POST /auth/2fa/enable
   */
  @Post('enable')
  async enableTwoFactor(
    @Request() req,
    @Body() body: { secret: string; token: string },
  ) {
    const userId = req.user.id;
    return this.twoFactorService.enableTwoFactor(
      userId,
      body.secret,
      body.token,
    );
  }

  /**
   * Verify 2FA token during login
   * POST /auth/2fa/verify
   */
  @Post('verify')
  @HttpCode(HttpStatus.OK)
  async verifyToken(@Request() req, @Body() body: { token: string }) {
    const userId = req.user.id;
    const isValid = await this.twoFactorService.verifyTwoFactorToken(
      userId,
      body.token,
    );
    return { valid: isValid };
  }

  /**
   * Disable 2FA for user
   * DELETE /auth/2fa/disable
   */
  @Delete('disable')
  async disableTwoFactor(@Request() req, @Body() body: { password: string }) {
    const userId = req.user.id;
    return this.twoFactorService.disableTwoFactor(userId, body.password);
  }

  /**
   * Generate new backup codes
   * POST /auth/2fa/backup-codes
   */
  @Post('backup-codes')
  async generateBackupCodes(@Request() req) {
    const userId = req.user.id;
    return this.twoFactorService.generateNewBackupCodes(userId);
  }

  /**
   * Get 2FA status for current user
   * GET /auth/2fa/status
   */
  @Get('status')
  async getStatus(@Request() req) {
    const userId = req.user.id;
    return this.twoFactorService.getTwoFactorStatus(userId);
  }

  /**
   * Check if 2FA is required for user
   * GET /auth/2fa/required
   */
  @Get('required')
  async checkRequired(@Request() req) {
    const userId = req.user.id;
    return this.twoFactorService.isTwoFactorRequired(userId);
  }
}

/**
 * Admin-only endpoints for school-wide 2FA enforcement
 */
@Controller('schools/:schoolId/2fa')
@UseGuards(JwtAuthGuard)
export class SchoolTwoFactorController {
  constructor(private twoFactorService: TwoFactorService) {}

  @Post('enforce')
  async enforceForSchool(@Request() req, @Param('schoolId') schoolId: string) {
    const adminUserId = req.user.id;
    return this.twoFactorService.enforceTwoFactorForSchool(
      schoolId,
      adminUserId,
    );
  }

  @Delete('enforce')
  async removeEnforcement(@Param('schoolId') schoolId: string) {
    return this.twoFactorService.removeTwoFactorEnforcement(schoolId);
  }
}
