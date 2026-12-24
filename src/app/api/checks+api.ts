import { and, desc, eq } from 'drizzle-orm';
import { z } from 'zod';

import { requireUser } from '@/server/auth';
import { checks, getDb, products, savedProducts } from '@/server/db';
import { readBody, route } from '@/server/http';
import { analyzeFor, getProductRow, recordCheck, requireProfile, toProduct, toSummary } from '@/server/products';
import type { Check, ProductCheck } from '@/shared/types';

export const GET = route(async (request): Promise<Check[]> => {
  const user = await requireUser(request);
  const rows = await getDb()
    .select({ check: checks, product: products })
    .from(checks)
    .innerJoin(products, eq(products.id, checks.productId))
    .where(eq(checks.userId, user.id))
    .orderBy(desc(checks.checkedAt))
    .limit(100);
  return rows.map(({ check, product }) => ({
    id: check.id,
    product: toSummary(product),
    verdict: check.verdict,
    score: check.score,
    checkedAt: check.checkedAt.toISOString(),
  }));
});

/** Checks a product against the signed-in user's profile and adds it to their history. */
export const POST = route(async (request): Promise<ProductCheck> => {
  const user = await requireUser(request);
  const { productId } = await readBody(request, z.object({ productId: z.uuid('We could not find that product.') }));
  const [row, profile, saved] = await Promise.all([
    getProductRow(productId, user.id),
    requireProfile(user.id),
    getDb().select({ id: savedProducts.productId }).from(savedProducts).where(and(eq(savedProducts.userId, user.id), eq(savedProducts.productId, productId))),
  ]);
  const analysis = await analyzeFor(row, profile);
  await recordCheck(user.id, productId, analysis);
  return { product: toProduct(row), analysis, saved: saved.length > 0 };
});

export const DELETE = route(async (request) => {
  const user = await requireUser(request);
  await getDb().delete(checks).where(eq(checks.userId, user.id));
});
