import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

const hasValidSmtpCredentials = (): boolean => {
  if (!env.SMTP_USER || !env.SMTP_PASS) return false;
  if (
    env.SMTP_USER.startsWith('your_') ||
    env.SMTP_PASS.startsWith('your_')
  ) {
    return false;
  }
  return true;
};

const transporter = hasValidSmtpCredentials()
  ? nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
    })
  : null;

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export const buildNotificationEmailHtml = (params: {
  title: string;
  message: string;
  link?: string;
}): string => {
  const safeTitle = escapeHtml(params.title);
  const safeMessage = escapeHtml(params.message);
  const linkBlock = params.link
    ? `<p style="margin-top: 16px;"><a href="${escapeHtml(
        `${env.CLIENT_URL}${params.link}`
      )}" style="display:inline-block;padding:10px 18px;background:#111827;color:#ffffff;text-decoration:none;border-radius:6px;">View Details</a></p>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${safeTitle}</title>
</head>
<body style="font-family: Arial, sans-serif; background:#f9fafb; padding:24px; color:#111827;">
  <div style="max-width:560px; margin:0 auto; background:#ffffff; border:1px solid #e5e7eb; border-radius:8px; padding:24px;">
    <h2 style="margin:0 0 12px 0; color:#111827;">ShopSphere Notification</h2>
    <h3 style="margin:0 0 8px 0; color:#1f2937;">${safeTitle}</h3>
    <p style="margin:0; line-height:1.6; color:#374151;">${safeMessage}</p>
    ${linkBlock}
    <hr style="margin:24px 0; border:none; border-top:1px solid #e5e7eb;" />
    <p style="margin:0; font-size:12px; color:#6b7280;">This is an automated email from ShopSphere.</p>
  </div>
</body>
</html>`;
};

export interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export const sendEmail = async (options: SendEmailOptions): Promise<void> => {
  if (!transporter) {
    if (env.NODE_ENV !== 'production') {
      console.log(
        `[Mailer Fallback] SMTP not configured. To: ${options.to} | Subject: ${options.subject}`
      );
    }
    return;
  }

  try {
    await transporter.sendMail({
      from: env.EMAIL_FROM,
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text,
    });
  } catch (error) {
    console.error('[Mailer Error] Failed to send email:', error);
  }
};
