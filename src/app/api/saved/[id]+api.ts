import { and, eq } from 'drizzle-orm';

import { requireUser } from '@/server/auth';
import { getDb, savedProducts } from '@/server/db';
import { parseId, route } from '@/server/http';
import { getProductRow } from '@/server/products';

export const PUT = route(async (request, { id }) => {
  const user = await requireUser(request);
  const product = await getProductRow(parseId(id), user.id);
  await getDb().insert(savedProducts).values({ userId: user.id, productId: product.id }).onConflictDoNothing();
});

export const DELETE = route(async (request, { id }) => {
  const user = await requireUser(request);
  await getDb().delete(savedProducts).where(and(eq(savedProducts.userId, user.id), eq(savedProducts.productId, parseId(id))));
});
