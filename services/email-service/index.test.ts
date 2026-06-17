import { sendEmail, healthCheck } from './index';

describe('email-service', () => {
  describe('sendEmail', () => {
    it('returns failure for an invalid email address', async () => {
      const result = await sendEmail('not-an-email', 'Hello', 'Body');
      expect(result.success).toBe(false);
      expect(result.messageId).toBeNull();
      expect(result.message).toContain('Invalid email address');
    });

    it('returns failure for an empty subject', async () => {
      const result = await sendEmail('user@example.com', '   ', 'Body');
      expect(result.success).toBe(false);
      expect(result.message).toContain('Subject must not be empty');
    });

    it('echoes to and subject in the result', async () => {
      const result = await sendEmail('user@example.com', 'Test Subject', 'Hello');
      expect(result.to).toBe('user@example.com');
      expect(result.subject).toBe('Test Subject');
    });

    it('returns a messageId prefixed with "msg-" on success', async () => {
      // 85% success rate; 20 attempts virtually guarantees a success
      let gotSuccess = false;
      for (let i = 0; i < 20; i++) {
        const result = await sendEmail('test@example.com', 'Hello', 'World');
        if (result.success) {
          expect(result.messageId).toMatch(/^msg-/);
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
