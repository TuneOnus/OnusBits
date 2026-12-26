import { createHash, randomBytes } from 'node:crypto';
import { type Request, type RequestHandler, type Response, Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { sql } from '../db';
import { hashPassword, isWeak, matches, newPassword } from './password';

const hash = (v: string) => createHash('sha256').update(v).digest('hex');
const username = z.string().trim().toLowerCase()
  .regex(/^[a-z][a-z0-9_]{3,29}$/, 'A username has 4 to 30 letters, digits or _, and starts with a letter.');
const password = z.string().min(1).max(200);
const code = z.string().max(60).transform((v) => v.toLowerCase().replace(/[^a-f0-9]/g, ''));

// Read out once and kept by the person: there is no email address to send a reset to.
const newCode = () => randomBytes(10).toString('hex').toUpperCase().match(/.{4}/g)!.join('-');
const codeHash = (v: string) => hash(v.toLowerCase().replaceAll('-', ''));

const refuse = (res: Response, status: number, error: string) => { res.status(status).json({ error }); };
const token = (req: Request) => hash(req.get('authorization')?.match(/^Bearer ([a-f0-9]{64})$/)?.[1] ?? '');

/** Checks the body, runs the step and sends every failure to the error handler. */
const step = <T>(schema: z.ZodType<T>, run: (input: T, req: Request, res: Response) => Promise<unknown>): RequestHandler =>
  (req, res, next) => {
    const input = schema.safeParse(req.body ?? {});
    if (!input.success) return refuse(res, 400, input.error.issues[0]!.message);
    run(input.data, req, res).catch(next);
  };

/** Signs in only if the password is still the one that was checked, so a reset at the same moment wins. */
async function openSession(userId: string, passwordHash: string) {
  const session = randomBytes(32).toString('hex');
  const [made] = await sql`WITH old AS (DELETE FROM sessions WHERE user_id = ${userId} AND expires_at < now())
    INSERT INTO sessions (token_hash, user_id, expires_at)
    SELECT ${hash(session)}, id, now() + interval '30 days' FROM users
    WHERE id = ${userId} AND password_hash = ${passwordHash} AND active RETURNING user_id`;
  return made ? session : null;
}

/** The signed-in person, or undefined. */
export async function person(req: Request) {
  const [user] = await sql`SELECT u.id, u.username, u.password_hash FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ${token(req)} AND s.expires_at > now() AND u.active`;
  return user as { id: string; username: string; password_hash: string } | undefined;
}

const SIGN_IN = 'Sign in first.';
const wait = { error: 'Too many tries. Wait 15 minutes.' };
const perAddress = rateLimit({ windowMs: 900_000, limit: 15, message: wait });
// Also slows down guessing one person's password from many addresses.
const perName = rateLimit({
  windowMs: 900_000, limit: 30, message: wait,
  keyGenerator: (req) => `name:${String(req.body?.username ?? '').trim().toLowerCase().slice(0, 40)}`,
});

export const accounts = Router();
accounts.use((_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });

accounts.get('/me', step(z.unknown(), async (_input, req, res) => {
  const me = await person(req);
  return me ? res.json({ username: me.username }) : refuse(res, 401, SIGN_IN);
}));

accounts.post('/register', perAddress, step(z.object({ username, password: newPassword }), async (input, _req, res) => {
  if (isWeak(input.password, input.username)) return refuse(res, 400, 'That password is easy to guess. Choose another.');
  const recovery = newCode();
  const passwordHash = await hashPassword(input.password);
  const [user] = await sql`INSERT INTO users (username, password_hash, recovery_hash)
    VALUES (${input.username}, ${passwordHash}, ${codeHash(recovery)}) ON CONFLICT DO NOTHING RETURNING id`;
  if (!user) return refuse(res, 409, 'That username is taken.');
  return res.status(201).json({ session: await openSession(user.id, passwordHash), username: input.username, recovery });
}));

accounts.post('/login', perAddress, perName, step(z.object({ username, password }), async (input, _req, res) => {
  const [user] = await sql`SELECT id, password_hash, active FROM users WHERE username = ${input.username}`;
  const right = await matches(input.password, user?.password_hash);
  // Said only to someone who knows the password.
  if (right && user && !user.active) return refuse(res, 403, 'This account is blocked.');
  const session = right && user && (await openSession(user.id, user.password_hash));
  return session ? res.json({ session, username: input.username }) : refuse(res, 401, 'That username and password do not match.');
}));

accounts.post('/logout', step(z.unknown(), async (_input, req, res) => {
  await sql`DELETE FROM sessions WHERE token_hash = ${token(req)}`;
  return res.json({ ok: true });
}));

// Forgotten password: the recovery code works once, signs out every device and is replaced.
accounts.post('/reset', perAddress, perName, step(z.object({ username, code, password: newPassword }), async (input, _req, res) => {
  if (isWeak(input.password, input.username)) return refuse(res, 400, 'That password is easy to guess. Choose another.');
  const recovery = newCode();
  const [user] = await sql`WITH u AS (
      UPDATE users SET password_hash = ${await hashPassword(input.password)}, recovery_hash = ${codeHash(recovery)}
      WHERE username = ${input.username} AND recovery_hash = ${hash(input.code)} AND active RETURNING id
    ), s AS (DELETE FROM sessions WHERE user_id IN (SELECT id FROM u))
    SELECT id FROM u`;
  return user ? res.json({ recovery }) : refuse(res, 400, 'That username and recovery code do not match.');
}));

accounts.post('/recovery', perAddress, step(z.object({ password }), async (input, req, res) => {
  const me = await person(req);
  if (!me) return refuse(res, 401, SIGN_IN);
  if (!(await matches(input.password, me.password_hash))) return refuse(res, 403, 'That password is not right.');
  const recovery = newCode();
  await sql`UPDATE users SET recovery_hash = ${codeHash(recovery)} WHERE id = ${me.id} AND password_hash = ${me.password_hash}`;
  return res.json({ recovery });
}));

accounts.post('/delete', perAddress, step(z.object({ password }), async (input, req, res) => {
  const me = await person(req);
  if (!me) return refuse(res, 401, SIGN_IN);
  if (!(await matches(input.password, me.password_hash))) return refuse(res, 403, 'That password is not right.');
  await sql`WITH gone AS (DELETE FROM users WHERE id = ${me.id} AND password_hash = ${me.password_hash} RETURNING id)
    DELETE FROM ai_use WHERE who IN (SELECT 'user:' || id FROM gone)`;
  return res.json({ ok: true });
}));
