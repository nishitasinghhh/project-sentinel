import { authenticateUser, healthCheck } from './index';

describe('auth-service', () => {
  describe('authenticateUser', () => {
    it('returns a result containing the correct userId', async () => {
      const result = await authenticateUser('user-123');
      expect(result.userId).toBe('user-123');
      expect(typeof result.success).toBe('boolean');
      expect(typeof result.message).toBe('string');
    });

    it('returns failure immediately for an empty userId', async () => {
      const result = await authenticateUser('');
      expect(result.success).toBe(false);
      expect(result.message).toContain('must not be empty');
    });

    it('eventually returns a successful authentication', async () => {
      // With 70% success rate, 20 attempts virtually guarantees a success
      let gotSuccess = false;
      for (let i = 0; i < 20; i++) {
        const result = await authenticateUser('user-456');
        if (result.success) { gotSuccess = true; break; }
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
