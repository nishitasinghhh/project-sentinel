import * as fs from 'fs';
import * as path from 'path';

const LOG_FILE = path.resolve(__dirname, '../logs/email-service.log');
const SERVICE_START = Date.now();
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function writeLog(message: string): void {
  const timestamp = new Date().toISOString();
  fs.mkdirSync(path.dirname(LOG_FILE), { recursive: true });
  fs.appendFileSync(LOG_FILE, `[${timestamp}] ${message}\n`);
}

/**
 * Sends an email to the specified recipient.
 * Randomly succeeds or fails to simulate real-world SMTP delivery conditions.
 * @param to - Recipient's email address
 * @param subject - Email subject line (must not be empty)
 * @param body - Email body content
 * @returns Promise resolving to an email delivery result
 */
export async function sendEmail(
  to: string,
  subject: string,
  body: string,
): Promise<{
  success: boolean;
  messageId: string | null;
  to: string;
  subject: string;
  message: string;
}> {
  if (!EMAIL_REGEX.test(to)) {
    writeLog(`sendEmail to="${to}" subject="${subject}" FAILURE reason="invalid email"`);
    return { success: false, messageId: null, to, subject, message: `Invalid email address: ${to}` };
  }

  if (!subject.trim()) {
    writeLog(`sendEmail to="${to}" subject="" FAILURE reason="empty subject"`);
    return { success: false, messageId: null, to, subject, message: 'Subject must not be empty' };
  }

  const success = Math.random() > 0.15;
  const messageId = success
    ? `msg-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
    : null;
  const message = success ? `Email delivered to ${to}` : 'Email delivery failed: SMTP error';

  writeLog(
    `sendEmail to="${to}" subject="${subject}" result=${success ? 'SUCCESS' : 'FAILURE'} msgId=${messageId ?? 'none'}`,
  );
  return { success, messageId, to, subject, message };
}

/**
 * Returns the current health status and uptime of the email service.
 * @returns Health status with HEALTHY status and uptime in milliseconds
 */
export function healthCheck(): { status: 'HEALTHY'; uptime: number } {
  const uptime = Date.now() - SERVICE_START;
  writeLog(`healthCheck uptime=${uptime}ms`);
  return { status: 'HEALTHY', uptime };
}
