"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ParentWelcomeEmail = void 0;
const env_1 = require("../env-config/env");
const ParentWelcomeEmail = ({ parentName, childName, schoolName, email, password, }) => `
<!DOCTYPE html>
<html>
  <head>
    <meta charset="UTF-8" />
    <title>Welcome to ${schoolName}</title>
    <style>
      body { font-family: Arial, sans-serif; background-color: #f5f6fa; padding: 20px; }
      .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; padding: 30px; border-radius: 10px; box-shadow: 0 2px 6px rgba(0,0,0,0.1); }
      h2 { color: #2d3436; }
      .credentials { background: #f1f2f6; padding: 15px; border-radius: 8px; margin: 15px 0; }
      .credentials p { margin: 0; font-size: 15px; }
      .btn { display: inline-block; padding: 10px 20px; background: #0984e3; color: white; border-radius: 6px; text-decoration: none; margin-top: 15px; }
      a { color: white; }
    </style>
  </head>
  <body>
    <div class="container">
      <h2>Welcome, ${parentName}!</h2>
      <p>We’re glad to have you as a parent at <strong>${schoolName}</strong>.</p>
      <p>Your account has been created to help you track your child <strong>${childName}</strong>’s academic progress, attendance, and reports.</p>

      <div class="credentials">
        <p><strong>Email:</strong> ${email}</p>
        <p><strong>Temporary Password:</strong> ${password}</p>
      </div>

      <p>Please log in using the button below and change your password after first sign-in.</p>

      <a href="${env_1.env.FRONTEND_URL}" class="btn">Access Parent Portal</a>

      <p style="margin-top: 30px; font-size: 13px; color: #636e72;">
        If you didn’t expect this email, please contact the school administrator.
      </p>
    </div>
  </body>
</html>
`;
exports.ParentWelcomeEmail = ParentWelcomeEmail;
//# sourceMappingURL=parent-welcome-email.js.map