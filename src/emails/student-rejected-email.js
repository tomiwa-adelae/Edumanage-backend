"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StudentRejectedEmail = void 0;
const StudentRejectedEmail = ({ studentName, schoolName, reason, }) => `
<!DOCTYPE html>
<html>
  <head>
    <meta charset="UTF-8" />
    <title>Application Update - ${schoolName}</title>
    <style>
      body { font-family: Arial, sans-serif; background-color: #f5f6fa; padding: 20px; }
      .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; padding: 30px; border-radius: 10px; box-shadow: 0 2px 6px rgba(0,0,0,0.1); }
      h2 { color: #d63031; }
      p { font-size: 15px; color: #2f3542; }
      .reason { background: #ffeaa7; padding: 12px; border-radius: 8px; margin: 15px 0; font-size: 14px; }
    </style>
  </head>
  <body>
    <div class="container">
      <h2>Hello ${studentName},</h2>
      <p>We regret to inform you that your student registration at <strong>${schoolName}</strong> could not be approved at this time.</p>
      
      ${reason
    ? `<div class="reason"><strong>Reason:</strong> ${reason}</div>`
    : ''}

      <p>If you believe this was a mistake or you would like to reapply, please contact the school administrator for further assistance.</p>

      <p style="margin-top: 30px; font-size: 13px; color: #636e72;">
        Thank you for your interest in ${schoolName}.
      </p>
    </div>
  </body>
</html>
`;
exports.StudentRejectedEmail = StudentRejectedEmail;
//# sourceMappingURL=student-rejected-email.js.map