import { and, count, eq, gte } from 'drizzle-orm';

import { requireUser } from '@/server/auth';
import { checks, getDb, savedProducts, users } from '@/server/db';
import { aiEnabled } from '@/server/explain';
import { route } from '@/server/http';
import { getProfile } from '@/server/products';
import type { Me } from '@/shared/types';

export const GET = route(async (request): Promise<Me> => {
  const user = await requireUser(request);
  const db = getDb();
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const [profile, [month], [saved]] = await Promise.all([
    getProfile(user.id),
    db.select({ n: count() }).from(checks).where(and(eq(checks.userId, user.id), gte(checks.checkedAt, monthStart))),
    db.select({ n: count() }).from(savedProducts).where(eq(savedProducts.userId, user.id)),
  ]);
  return { user, profile, counts: { checksThisMonth: month.n, saved: saved.n }, aiEnabled: aiEnabled() };
});

/** Deletes the account and, through cascades, everything attached to it. */
export const DELETE = route(async (request) => {
  const user = await requireUser(request);
  await getDb().delete(users).where(eq(users.id, user.id));
});
