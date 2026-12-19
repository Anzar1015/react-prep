import { describe, expect, it } from 'vitest';
import { apiErrorSchema, healthSchema } from './api.ts';

describe('API schemas', () => {
  it('accepts a well-formed error', () => {
    const parsed = apiErrorSchema.parse({
      error: {
        code: 'validation_failed',
        message: 'The request is not valid.',
        issues: [{ path: 'email', message: 'Invalid email' }],
        requestId: 'abc',
      },
    });
    expect(parsed.error.issues).toHaveLength(1);
  });

  it('rejects an unknown error code', () => {
    expect(
      apiErrorSchema.safeParse({ error: { code: 'oops', message: '' } }).success,
    ).toBe(false);
  });

  it('requires an ISO timestamp in health responses', () => {
    const base = { status: 'ok', version: 'dev', uptimeSeconds: 1 };
    expect(healthSchema.safeParse({ ...base, timestamp: 'yesterday' }).success).toBe(
      false,
    );
    expect(
      healthSchema.safeParse({ ...base, timestamp: new Date().toISOString() }).success,
    ).toBe(true);
  });
});
