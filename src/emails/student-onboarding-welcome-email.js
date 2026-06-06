"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StudentOnboardingWelcomeEmail = void 0;
const env_1 = require("../src/env-config/env");
const StudentOnboardingWelcomeEmail = ({ studentName, schoolName }) => `
  <!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Welcome to EduManage</title>
    <style>
      body {
        font-family: 'Segoe UI', Arial, sans-serif;
        background-color: #f8f9fc;
        color: #333333;
        margin: 0;
        padding: 0;
      }

      .container {
        max-width: 600px;
        background: #ffffff;
        margin: 30px auto;
        border-radius: 10px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
        overflow: hidden;
      }

      .header {
        background: #2d6ae3;
        color: white;
        text-align: center;
        padding: 30px 20px;
      }

      .header h1 {
        margin: 0;
        font-size: 24px;
        letter-spacing: 0.5px;
      }

      .content {
        padding: 30px 25px;
        line-height: 1.7;
      }

      .content h2 {
        color: #2d6ae3;
        margin-top: 0;
      }

      .button {
        display: inline-block;
        background-color: #2d6ae3;
        color: #ffffff !important;
        padding: 12px 22px;
        border-radius: 6px;
        text-decoration: none;
        font-weight: 500;
        margin: 15px 0;
      }

      .footer {
        text-align: center;
        padding: 20px;
        background: #f1f4f9;
        font-size: 13px;
        color: #777;
      }

      .footer a {
        color: #2d6ae3;
        text-decoration: none;
      }

      @media only screen and (max-width: 600px) {
        .content {
          padding: 25px 18px;
        }
      }
    </style>
  </head>

  <body>
    <div class="container">
      <div class="header">
        <h1>Welcome to ${schoolName}</h1>
      </div>

      <div class="content">
        <h2>Hello ${studentName},</h2>

        <p>
          We’re thrilled to welcome you to <b>${schoolName}</b> — where excellence meets dedication! 
          Your account has been successfully created, and you’re now part of our amazing team.
        </p>

        <p>
          You can now log in to your EduManage dashboard to access your workspace, manage your classes, 
          and view important announcements.
        </p>

        <p style="text-align: center;">
          <a
            href="${env_1.env.FRONTEND_URL}"
            class="button"
            target="_blank"
            >Go to Dashboard</a
          >
        </p>

        <p>
          If you have any questions, feel free to reach out to your school administrator or 
          reply to this email for assistance.
        </p>

        <p>Once again, welcome aboard! 🎉</p>

        <p>Warm regards,<br /><b>The EduManage Team</b></p>
      </div>

      <div class="footer">
        <p>
          © 2026 EduManage School Management. All rights reserved.<br />
          <a href="${env_1.env.FRONTEND_URL}">Visit our website</a>
        </p>
      </div>
    </div>
  </body>
</html>

`;
exports.StudentOnboardingWelcomeEmail = StudentOnboardingWelcomeEmail;
//# sourceMappingURL=student-onboarding-welcome-email.js.map