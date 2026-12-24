import { requireUser } from '@/server/auth';
import { parseId, route } from '@/server/http';
import { findAlternatives, getProductRow } from '@/server/products';

export const GET = route(async (request, { id }) => {
  const user = await requireUser(request);
  return findAlternatives(await getProductRow(parseId(id), user.id), user.id);
});
