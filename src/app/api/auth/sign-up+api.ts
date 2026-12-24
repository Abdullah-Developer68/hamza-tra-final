import { z } from 'zod';

import { createSession, hashPassword } from '@/server/auth';
import { DEMO_EMAIL } from '@/server/demo';
import { getDb, users } from '@/server/db';
import { HttpError, rateLimit, readBody, route } from '@/server/http';

const Body = z.object({
  name: z.string().trim().min(1, 'Enter your name.').max(60, 'That name is too long.'),
  email: z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address.').max(254)),
  password: z.string().min(8, 'Use at least 8 characters for your password.').max(200, 'That password is too long.'),
});

export const POST = route(async (request) => {
  const { name, email, password } = await readBody(request, Body);
  if (email === DEMO_EMAIL) throw new HttpError(409, 'An account with this email already exists. Sign in instead.');
  rateLimit(`sign-up:${email}`, 5, 15 * 60_000);
  const [user] = await getDb()
    .insert(users)
    .values({ name, email, passwordHash: await hashPassword(password) })
    .onConflictDoNothing({ target: users.email })
    .returning({ id: users.id });
  if (!user) throw new HttpError(409, 'An account with this email already exists. Sign in instead.');
  return { token: await createSession(user.id) };
});
