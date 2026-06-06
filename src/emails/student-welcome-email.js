"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StudentWelcomeEmail = void 0;
const env_1 = require("../src/env-config/env");
const StudentWelcomeEmail = ({ studentName, schoolName, email, password, studentClass, }) => `
<!DOCTYPE html>
<html>
  <head>
    <meta charset="UTF-8" />
    <title>Welcome to ${schoolName}</title>
    <style>
      body {
        font-family: Arial, sans-serif;
        background-color: #f5f6fa;
        padding: 20px;
      }
      .container {
        max-width: 600px;
        margin: 0 auto;
        background-color: #ffffff;
        padding: 30px;
        border-radius: 10px;
        box-shadow: 0 2px 6px rgba(0,0,0,0.1);
      }
      h2 {
        color: #2d3436;
      }
      p {
        color: #2f3542;
        line-height: 1.6;
      }
      .credentials {
        background: #f1f2f6;
        padding: 15px;
        border-radius: 8px;
        margin: 15px 0;
      }
      .credentials p {
        margin: 0;
        font-size: 15px;
      }
      .btn {
        display: inline-block;
        padding: 10px 20px;
        background: #00b894;
        color: white !important;
        border-radius: 6px;
        text-decoration: none;
        margin-top: 15px;
      }
      a { color: white; }
    </style>
  </head>
  <body>
    <div class="container">
      <h2>Welcome, ${studentName}! 🎉</h2>
      <p>We’re excited to have you at <strong>${schoolName}</strong>.</p>
      <p>Your student account has been created as a student for ${studentClass}. You can log in to view your classes, assignments, and other school updates.</p>

      <div class="credentials">
        <p><strong>Email:</strong> ${email}</p>
        <p><strong>Temporary Password:</strong> ${password}</p>
      </div>

      <p>Please log in using the button below and remember to change your password after your first login for security.</p>

      <a href="${env_1.env.FRONTEND_URL}" class="btn">Access Your Portal</a>

      <p style="margin-top: 30px; font-size: 13px; color: #636e72;">
        If you didn’t expect this email, please reach out to your school administrator.
      </p>
    </div>
  </body>
</html>
`;
exports.StudentWelcomeEmail = StudentWelcomeEmail;
//# sourceMappingURL=student-welcome-email.js.map