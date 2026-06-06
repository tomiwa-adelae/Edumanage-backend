"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ConfirmSchoolEmail = void 0;
const env_1 = require("../src/env-config/env");
const ConfirmSchoolEmail = ({ adminName, schoolName, }) => {
    return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>Confirm your school registration</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f4f6f8;font-family:Inter, Arial, sans-serif;">
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background-color:#f4f6f8;padding:24px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" cellpadding="0" cellspacing="0" width="640" style="max-width:640px;background:#ffffff;border-radius:8px;overflow:hidden;box-shadow:0 6px 18px rgba(0,0,0,0.06)">
            <!-- Header -->
            <tr>
              <td style="padding:28px 32px;border-bottom:1px solid #eef1f4;display:flex;align-items:center;gap:16px;">
                <!-- Optional logo: replace src with your logo or remove the img -->
                <img src="{{logoUrl}}" alt="Project Star" width="56" height="56" style="object-fit:contain;border-radius:8px;display:block;" />
                <div>
                  <h1 style="margin:0;font-size:18px;color:#0b1226;">Project Star</h1>
                  <p style="margin:4px 0 0;font-size:13px;color:#6b7280;">School management platform — Ibadan, Oyo State</p>
                </div>
              </td>
            </tr>

            <!-- Body -->
            <tr>
              <td style="padding:28px 32px;">
                <h2 style="margin:0 0 12px;font-size:20px;color:#0b1226;">Welcome, ${adminName} 👋</h2>

                <p style="margin:0 0 16px;color:#374151;line-height:1.5;">
                  Thank you for registering <strong>${schoolName}</strong> with <strong>Project Star</strong>.
                  We’re excited to help modernize and streamline your school’s operations — attendance, assessments, communication, and payments — all in one place.
                </p>

                <p style="margin:0 0 20px;color:#374151;line-height:1.5;">
                  Before you can begin, please confirm your school email address by clicking the button below. This helps us secure your account and ensures important messages reach you.
                </p>

                <!-- CTA -->
                <table role="presentation" cellpadding="0" cellspacing="0" style="margin:20px 0;">
                  <tr>
                    <td align="center">
                      <a href="{{verificationLink}}" target="_blank"
                         style="display:inline-block;padding:12px 22px;background:#2563eb;color:#ffffff;border-radius:8px;text-decoration:none;font-weight:600;">
                        Confirm & Activate School
                      </a>
                    </td>
                  </tr>
                </table>

                <p style="margin:0 0 12px;color:#475569;line-height:1.5;">
                  After confirmation you can <a href="${env_1.env.FRONTEND_URL}" style="color:#2563eb;text-decoration:none;">log in here</a> and complete your school profile, invite teachers, and upload students.
                </p>

                <hr style="border:none;border-top:1px solid #eef1f4;margin:22px 0;" />

                <h3 style="margin:0 0 8px;font-size:15px;color:#0b1226;">Quick checklist</h3>
                <ul style="margin:0 0 8px 18px;color:#374151;line-height:1.6;">
                  <li>Confirm your school email (above)</li>
                  <li>Complete school profile (address, sessions, terms)</li>
                  <li>Invite school admins & teachers</li>
                  <li>Upload student roster (CSV) or add students manually</li>
                </ul>

                <p style="margin:16px 0 0;color:#374151;line-height:1.5;">
                  If you didn't register this school or if something looks wrong, please contact our support team immediately at
                   <a href="mailto:${env_1.env.SUPPORT_EMAIL_ADDRESS}" style="color:#2563eb;text-decoration:none;">${env_1.env.SUPPORT_EMAIL_ADDRESS}</a>
                  <span style="color:#6b7280;">{{}}</span>.
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:20px 32px;background:#fafafb;border-top:1px solid #eef1f4;">
                <p style="margin:0;font-size:13px;color:#6b7280;">
                  © 2026 Project Star. Built for schools in Ibadan, Oyo State.
                </p>
                <p style="margin:8px 0 0;font-size:12px;color:#9aa3b2;">
                  Project Star — Modern school management. If you prefer not to receive these emails, contact
                  <a href="mailto:${env_1.env.SUPPORT_EMAIL_ADDRESS}" style="color:#2563eb;text-decoration:none;">${env_1.env.SUPPORT_EMAIL_ADDRESS}</a>
                </p>
              </td>
            </tr>
          </table>

          <!-- Outside small note -->
          <div style="max-width:640px;margin:12px auto 0;color:#9aa3b2;font-size:12px;text-align:center;">
            Need help? Visit <a href="${env_1.env.FRONTEND_URL}" style="color:#2563eb;text-decoration:none;">Project Star</a> or email
            <a href="mailto:${env_1.env.SUPPORT_EMAIL_ADDRESS}" style="color:#2563eb;text-decoration:none;">${env_1.env.SUPPORT_EMAIL_ADDRESS}</a>
          </div>
        </td>
      </tr>
    </table>
  </body>
</html> `;
};
exports.ConfirmSchoolEmail = ConfirmSchoolEmail;
//# sourceMappingURL=confirm-school-email.js.map