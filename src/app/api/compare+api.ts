import { requireUser } from '@/server/auth';
import { HttpError, parseId, route } from '@/server/http';
import { analyzeFor, getProductRow, requireProfile, toProduct } from '@/server/products';

/** Side-by-side results for two or three products. Does not add to history. */
export const GET = route(async (request) => {
  const user = await requireUser(request);
  const ids = [...new Set((new URL(request.url).searchParams.get('ids') ?? '').split(',').filter(Boolean))].map(parseId);
  if (ids.length < 2 || ids.length > 3) throw new HttpError(400, 'Choose two or three products to compare.');
  const profile = await requireProfile(user.id);
  return Promise.all(
    ids.map(async (id) => {
      const row = await getProductRow(id, user.id);
      return { product: toProduct(row), analysis: await analyzeFor(row, profile) };
    }),
  );
});
