import { requireUser } from '@/server/auth';
import { explain } from '@/server/explain';
import { parseId, route } from '@/server/http';
import { analyzeFor, getProductRow, requireProfile, toProduct } from '@/server/products';

export const POST = route(async (request, { id }) => {
  const user = await requireUser(request);
  const [row, profile] = await Promise.all([getProductRow(parseId(id), user.id), requireProfile(user.id)]);
  return explain(user.id, toProduct(row), await analyzeFor(row, profile), profile);
});
