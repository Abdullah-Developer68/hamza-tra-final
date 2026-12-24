import { desc, eq } from 'drizzle-orm';

import { requireUser } from '@/server/auth';
import { getDb, products, savedProducts } from '@/server/db';
import { route } from '@/server/http';
import { toSummary } from '@/server/products';

export const GET = route(async (request) => {
  const user = await requireUser(request);
  const rows = await getDb()
    .select({ product: products })
    .from(savedProducts)
    .innerJoin(products, eq(products.id, savedProducts.productId))
    .where(eq(savedProducts.userId, user.id))
    .orderBy(desc(savedProducts.createdAt));
  return rows.map((r) => toSummary(r.product));
});
