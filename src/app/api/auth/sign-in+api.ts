import { eq } from 'drizzle-orm';
import { z } from 'zod';

import { createSession, verifyPassword } from '@/server/auth';
import { getDb, users } from '@/server/db';
import { HttpError, rateLimit, readBody, route } from '@/server/http';

const Body = z.object({
  email: z.string().trim().toLowerCase().min(1, 'Enter your email address.').max(254),
  password: z.string().min(1, 'Enter your password.').max(200),
});

export const POST = route(async (request) => {
  const { email, password } = await readBody(request, Body);
  rateLimit(`sign-in:${email}`, 10, 15 * 60_000);
  const [user] = await getDb().select().from(users).where(eq(users.email, email));
  if (!(await verifyPassword(password, user?.passwordHash ?? null))) {
    throw new HttpError(401, 'That email and password do not match.');
  }
  return { token: await createSession(user.id) };
});
