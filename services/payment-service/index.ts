import * as fs from 'fs';
import * as path from 'path';

const LOG_FILE = path.resolve(__dirname, '../logs/payment-service.log');
const SERVICE_START = Date.now();
const SUPPORTED_CURRENCIES = new Set(['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD']);

function writeLog(message: string): void {
  const timestamp = new Date().toISOString();
  fs.mkdirSync(path.dirname(LOG_FILE), { recursive: true });
  fs.appendFileSync(LOG_FILE, `[${timestamp}] ${message}\n`);
}

/**
 * Processes a payment for the given amount and currency.
 * Randomly succeeds or fails to simulate real-world payment gateway conditions.
 * @param amount - The payment amount (must be positive)
 * @param currency - ISO 4217 currency code (e.g., "USD", "EUR")
 * @returns Promise resolving to a payment processing result
 */
export async function processPayment(
  amount: number,
  currency: string,
): Promise<{
  success: boolean;
  transactionId: string | null;
  amount: number;
  currency: string;
  message: string;
}< {
  if (amount <= 0) {
    writeLog(`processPayment amount=${amount} currency=${currency} FAILURE reason="invalid amount"`);
    return { success: false, transactionId: null, amount, currency, message: 'Invalid amount: must be positive' };
  }

  const normalizedCurrency = currency.toUpperCase();
  if (!SUPPORTED_CURRENCIES.has(normalizedCurrency)) {
    writeLog(`processPayment amount=${amount} currency=${currency} FAILURE reason="unsupported currency"`);
    return { success: false, transactionId: null, amount, currency, message: `Unsupported currency: ${currency}` };
  }

  const success = Math.random() > 0.2;
  const transactionId = success
    ? `txn-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
    : null;
  const message = success
    ? `Payment of ${amount} ${normalizedCurrency} processed successfully`
    : 'Payment declined by processor';

  writeLog(
    `processPayment amount=${amount} currency=${normalizedCurrency} result=${success ? 'SUCCESS' : 'FAILURE'} txnId=${transactionId ?? 'none'}`,
  );
  return { success, transactionId, amount, currency: normalizedCurrency, message };
}

/**
 * Returns the current health status and uptime of the payment service.
 * @returns Health status with HEALTHY status and uptime in milliseconds
 */
export function healthCheck(): { status: 'HEALTHY'; uptime: number } {
  const uptime = Date.now() - SERVICE_START;
  writeLog(`healthCheck uptime=${uptime}ms`);
  return { status: 'HEALTHY', uptime };
}
