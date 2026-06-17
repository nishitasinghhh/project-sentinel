import * as fs from 'fs';
import * as path from 'path';

const LOG_FILE = path.resolve(__dirname, '../logs/auth-service.log');
const SERVICE_START = Date.now();

function writeLog(message: string): void {
  const timestamp = new Date().toISOString();
  fs.mkdirSync(path.dirname(LOG_FILE), { recursive: true });
  fs.appendFileSync(LOG_FILE, `[${timestamp}] ${message}\n`);
}

/**
 * Authenticates a user by ID. Randomly succeeds or fails to simulate real-world conditions.
 * @param userId - The unique identifier of the user to authenticate
 * @returns Promise resolving to an authentication result
 */
export async function authenticateUser(userId: string): Promise<{
  success: boolean;
  userId: string;
  message: string;
}> {
  if (!userId || userId.trim() === '') {
    writeLog(`authenticateUser userId="" FAILURE reason="empty userId"`);
    return { success: false, userId, message: 'Invalid userId: must not be empty' };
  }

  const success = Math.random() > 0.3;
  const message = success ? 'Authentication successful' : 'Authentication failed: random rejection';
  writeLog(`authenticateUser userId=${userId} result=${success ? 'SUCCESS' : 'FAILURE'}`);
  return { success, userId, message };
}

/**
 * Returns the current health status and uptime of the auth service.
 * @returns Health status with HEALTHY status and uptime in milliseconds
 */
export function healthCheck(): { status: 'HEALTHY'; uptime: number } {
  const uptime = Date.now() - SERVICE_START;
  writeLog(`healthCheck uptime=${uptime}ms`);
  return { status: 'HEALTHY', uptime };
}
