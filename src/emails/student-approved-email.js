"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StudentApprovedEmail = void 0;
const env_1 = require("../src/env-config/env");
const StudentApprovedEmail = ({ studentName, schoolName, admissionNumber, }) => `
<!DOCTYPE html>
<html>
  <head>
    <meta charset="UTF-8" />
    <title>Welcome to ${schoolName}</title>
    <style>
      body { font-family: Arial, sans-serif; background-color: #f5f6fa; padding: 20px; }
      .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; padding: 30px; border-radius: 10px; box-shadow: 0 2px 6px rgba(0,0,0,0.1); }
      h2 { color: #2d3436; }
      p { font-size: 15px; color: #2f3542; }
      .btn { display: inline-block; padding: 10px 20px; background: #00b894; color: white; border-radius: 6px; text-decoration: none; margin-top: 15px; } 
      a { color: white; }
    </style>
  </head>
  <body>
    <div class="container">
      <h2>Congratulations, ${studentName}!</h2>
      <p>Your student account has been successfully <strong>approved</strong> at <strong>${schoolName}</strong>. Your admission number is <strong>${admissionNumber}</strong></p>
      <p>You can now log in to your student dashboard and access all your features and resources.</p>

      <a href="${env_1.env.FRONTEND_URL}" class="btn">Go to Dashboard</a>

      <p style="margin-top: 30px; font-size: 13px; color: #636e72;">
        If you didn’t expect this email, please contact your school administrator.
      </p>
    </div>
  </body>
</html>
`;
exports.StudentApprovedEmail = StudentApprovedEmail;
//# sourceMappingURL=student-approved-email.js.map