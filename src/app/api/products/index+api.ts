import { z } from 'zod';

import { requireUser } from '@/server/auth';
import { getDb, products } from '@/server/db';
import { HttpError, rateLimit, readBody, route } from '@/server/http';
import { normalizeBarcode } from '@/server/open-beauty-facts';
import { searchProducts, toProduct } from '@/server/products';
import { CATEGORY_KEYS } from '@/shared/constants';
import { parseIngredients } from '@/shared/parse';

const Query = z.object({
  q: z.string().trim().max(80).default(''),
  category: z.enum(CATEGORY_KEYS).nullable().default(null),
});

export const GET = route(async (request) => {
  const user = await requireUser(request);
  const params = new URL(request.url).searchParams;
  const { q, category } = Query.parse({ q: params.get('q') ?? '', category: params.get('category') || null });
  if (q) rateLimit(`search:${user.id}`, 60, 60_000);
  return searchProducts(q, category, user.id);
});

const Body = z.object({
  name: z.string().trim().min(2, 'Enter the product name.').max(160, 'That name is too long.'),
  brand: z.string().trim().max(80, 'That brand name is too long.').default(''),
  category: z.enum(CATEGORY_KEYS),
  ingredientsText: z.string().trim().min(3, 'Enter the ingredient list.').max(6000, 'That ingredient list is too long.'),
  barcode: z.string().trim().nullish(),
});

export const POST = route(async (request) => {
  const user = await requireUser(request);
  const { barcode, brand, ...rest } = await readBody(request, Body);
  if (parseIngredients(rest.ingredientsText).length < 2) {
    throw new HttpError(400, 'Separate the ingredients with commas, as they appear on the label.');
  }
  const [row] = await getDb()
    .insert(products)
    .values({
      ...rest,
      brand: brand || null,
      barcode: barcode ? normalizeBarcode(barcode) : null,
      source: 'user',
      createdBy: user.id,
    })
    .returning();
  return toProduct(row);
});
