import bcrypt from 'bcryptjs';
import { z } from 'zod';

// bcrypt reads 72 bytes and ignores the rest, so longer ones are refused.
export const newPassword = z.string().min(8, 'Use at least 8 characters for the password.')
  .refine((v) => Buffer.byteLength(v) <= 72, 'That password is too long.');

const common = new Set(['password', 'passw0rd', 'p@ssword', 'p@ssw0rd', 'qwerty', 'qwertyuiop', 'iloveyou', 'letmein',
  'welcome', 'admin', 'changeme', 'sunshine', 'princess', 'football', 'baseball', 'cricket', 'abc', 'onusbits', 'tuneonus']);

/** Too easy to guess: a well-known word with digits after it, one repeated letter, a run of digits, or the username. */
export function isWeak(password: string, username: string) {
  const p = password.toLowerCase();
  return common.has(p.replace(/\d*$/, '')) || /^(.)\1+$/.test(p)
    || '01234567890123456789'.includes(p) || '98765432109876543210'.includes(p) || p === username;
}

export const hashPassword = (password: string) => bcrypt.hash(password, 12);

// Compares against a dummy when there is no such person, so the answer takes as long.
const nobody = '$2b$12$' + 'a'.repeat(53);
export const matches = (password: string, hash?: string) => bcrypt.compare(password, hash ?? nobody);
