"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TeacherAssignmentEmail = void 0;
const TeacherAssignmentEmail = ({ teacherName, schoolName, type, className, subjects, dashboardUrl, }) => {
    const subjectList = subjects?.length
        ? `<ul style="padding-left:20px; margin-top:6px;">${subjects
            .map((s) => `<li>${s}</li>`)
            .join('')}</ul>`
        : '';
    return `
  <div style="font-family: 'Segoe UI', sans-serif; line-height: 1.7; color: #222; max-width: 600px; margin: auto;">
    <div style="background: #2563eb; padding: 16px; border-radius: 10px 10px 0 0; color: white;">
      <h2 style="margin:0;">EduManage School Management</h2>
    </div>

    <div style="background: #fff; padding: 24px; border: 1px solid #eee; border-top: none; border-radius: 0 0 10px 10px;">
      <p>Dear <strong>${teacherName}</strong>,</p>

      <p>
        You’ve been assigned new ${type === 'BOTH' ? 'class and subject' : type.toLowerCase()} responsibilities at <strong>${schoolName}</strong>.
      </p>

      ${type === 'CLASS' || type === 'BOTH'
        ? `<p><strong>Class Assigned:</strong> ${className}</p>`
        : ''}

      ${type === 'SUBJECT' || type === 'BOTH'
        ? `<p><strong>Subject${subjects.length > 1 ? 's' : ''} Assigned:</strong></p>${subjectList}`
        : ''}

      <p style="margin-top: 20px;">You can view your assignments and details on your EduManage dashboard.</p>

      <div style="text-align:center; margin-top: 24px;">
        <a href="${dashboardUrl}" 
          style="background: #2563eb; color: white; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-weight: 600;">
          View Assignment
        </a>
      </div>

      <p style="margin-top: 24px;">Best regards,<br><strong>${schoolName} Administration</strong></p>
    </div>
  </div>
`;
};
exports.TeacherAssignmentEmail = TeacherAssignmentEmail;
//# sourceMappingURL=teacher-assignment-email.js.map