import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from './password.ts';

describe('passwords', () => {
  it('verifies the right password and rejects others', async () => {
    const hash = await hashPassword('correct horse battery');
    expect(hash).toMatch(/^scrypt\$16384\$8\$5\$[\w-]+\$[\w-]+$/);
    expect(await verifyPassword('correct horse battery', hash)).toBe(true);
    expect(await verifyPassword('correct horse batterY', hash)).toBe(false);
  });

  it('salts every hash', async () => {
    expect(await hashPassword('same')).not.toBe(await hashPassword('same'));
  });

  it('treats differently composed characters as the same password', async () => {
    // "é" as one code point, then as "e" plus a combining accent.
    const hash = await hashPassword('café au lait');
    expect(await verifyPassword('café au lait', hash)).toBe(true);
  });

  it('rejects stored values it does not understand', async () => {
    expect(await verifyPassword('x', 'plaintext')).toBe(false);
    expect(await verifyPassword('x', 'scrypt$nope$8$1$c2FsdA$aGFzaA')).toBe(false);
  });
});
