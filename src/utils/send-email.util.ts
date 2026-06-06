import Mailjet from 'node-mailjet';
import { Logger } from '@nestjs/common';

const mailjet = Mailjet.apiConnect(
  process.env.MAILJET_API_PUBLIC_KEY!,
  process.env.MAILJET_API_PRIVATE_KEY!,
);

const logger = new Logger('EmailUtil');

export async function sendEmail({
  to,
  name,
  subject,
  html,
  retry = true,
}: {
  to: string;
  name?: string;
  subject: string;
  html: string;
  retry?: boolean;
}) {
  try {
    await mailjet.post('send', { version: 'v3.1' }).request({
      Messages: [
        {
          From: {
            Email: process.env.SENDER_EMAIL_ADDRESS,
            Name: 'EduManage School Management',
          },
          To: [{ Email: to, Name: name || to }],
          Subject: subject,
          HTMLPart: html,
        },
      ],
    });
    logger.log(`✅ Email sent successfully to ${to}`);
  } catch (error: any) {
    logger.error(`❌ Email failed to ${to}: ${error.message}`);

    if (retry && error.code === 'EAI_AGAIN') {
      logger.warn(`Retrying email for ${to} due to DNS issue...`);
      await new Promise((res) => setTimeout(res, 2000));
      return sendEmail({ to, name, subject, html, retry: false });
    }
  }
}
