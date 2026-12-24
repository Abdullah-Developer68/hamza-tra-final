import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

import { and, eq, gt, lt } from 'drizzle-orm';

import type { User } from '../shared/types';
import { getDb, sessions, users } from './db';
import { HttpError } from './http';

const SESSION_DAYS = 30;
const COST = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

const derive = (password: string, salt: Buffer) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(password.normalize('NFKC'), salt, 32, COST, (error, key) => (error ? reject(error) : resolve(key))),
  );

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return `${salt.toString('base64')}:${(await derive(password, salt)).toString('base64')}`;
}

/** Pass `null` when the account does not exist: it takes the same time, so emails cannot be probed. */
export async function verifyPassword(password: string, stored: string | null): Promise<boolean> {
  const [salt, hash] = (stored ?? `${'A'.repeat(22)}==:${'A'.repeat(43)}=`).split(':').map((p) => Buffer.from(p, 'base64'));
  const matches = timingSafeEqual(await derive(password, salt), hash);
  return stored !== null && matches;
}

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

export async function createSession(userId: string): Promise<string> {
  const db = getDb();
  const token = randomBytes(32).toString('base64url');
  await db.delete(sessions).where(and(eq(sessions.userId, userId), lt(sessions.expiresAt, new Date())));
  await db.insert(sessions).values({
    tokenHash: hashToken(token),
    userId,
    expiresAt: new Date(Date.now() + SESSION_DAYS * 86_400_000),
  });
  return token;
}

const bearer = (request: Request) => /^Bearer (\S+)$/.exec(request.headers.get('authorization') ?? '')?.[1];

export async function requireUser(request: Request): Promise<User> {
  const token = bearer(request);
  if (!token) throw new HttpError(401, 'Please sign in.');
  const [user] = await getDb()
    .select({ id: users.id, name: users.name, email: users.email })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.tokenHash, hashToken(token)), gt(sessions.expiresAt, new Date())));
  if (!user) throw new HttpError(401, 'Your session has ended. Please sign in again.');
  return user;
}

export async function endSession(request: Request): Promise<void> {
  const token = bearer(request);
  if (token) await getDb().delete(sessions).where(eq(sessions.tokenHash, hashToken(token)));
}
