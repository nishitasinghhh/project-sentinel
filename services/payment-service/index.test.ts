import { processPayment, healthCheck } from './index';

describe('payment-service', () => {
  describe('processPayment', () => {
    it('returns failure for a zero amount', async () => {
      const result = await processPayment(0, 'USD');
      expect(result.success).toBe(false);
      expect(result.transactionId).toBeNull();
      expect(result.message).toContain('must be positive');
    });

    it('returns failure for a negative amount', async () => {
      const result = await processPayment(-50, 'USD');
      expect(result.success).toBe(false);
      expect(result.transactionId).toBeNull();
    });

    it('returns failure for an unsupported currency', async () => {
      const result = await processPayment(100, 'XYZ');
      expect(result.success).toBe(false);
      expect(result.message).toContain('Unsupported currency');
    });

    it('echoes amount and normalized currency in the result', async () => {
      const result = await processPayment(49.99, 'usd');
      expect(result.amount).toBe(49.99);
      expect(result.currency).toBe('USD');
    });

    it('returns a transactionId prefixed with "txn-" on success', async () => {
      // 80% success rate; 20 attempts virtually guarantees a success
      let gotSuccess = false;
      for (let i = 0; i < 20; i++) {
        const result = await processPayment(100, 'EUR');
        if (result.success) {
          expect(result.transactionId).toMatch(/^txn-/);
          gotSuccess = true;
          break;
        }
      }
      expect(gotSuccess).toBe(true);
    });
  });

  describe('healthCheck', () => {
    it('returns HEALTHY status', () => {
      expect(healthCheck().status).toBe('HEALTHY');
    });

    it('returns a non-negative uptime in milliseconds', () => {
      expect(healthCheck().uptime).toBeGreaterThanOrEqual(0);
    });
  });
});
