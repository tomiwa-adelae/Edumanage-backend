export const PasswordResetEmail = ({
  name,
  schoolName,
  email,
  password,
}: {
  name: string;
  schoolName: string;
  email: string;
  password: string;
}) => `
  <div style="font-family: Arial, sans-serif; color: #333;">
    <h2 style="color: #2b6cb0;">${schoolName} - Password Reset</h2>
    <p>Dear ${name},</p>
    <p>Your account password has been reset by an administrator.</p>
    <p>Please find your new login credentials below:</p>

    <div style="
      background: #f7fafc;
      padding: 12px 16px;
      border-radius: 8px;
      border: 1px solid #e2e8f0;
      margin: 10px 0;">
      <p><strong>Email:</strong> ${email}</p>
      <p><strong>New Password:</strong> ${password}</p>
    </div>

    <p>
      For security reasons, we recommend changing this password
      immediately after logging in.
    </p>

    <p>
      <a href="${process.env.FRONTEND_URL}" style="
        display: inline-block;
        background-color: #2b6cb0;
        color: white;
        padding: 10px 16px;
        border-radius: 6px;
        text-decoration: none;
        font-weight: bold;
      ">Login to Your Account</a>
    </p>

    <p style="margin-top: 20px; color: #555;">
      Best regards,<br/>
      <strong>${schoolName} IT Department</strong><br/>
      <small>Powered by EduManage School Management</small>
    </p>
  </div>
`;
