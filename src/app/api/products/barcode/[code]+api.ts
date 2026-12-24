import { requireUser } from '@/server/auth';
import { HttpError, rateLimit, route } from '@/server/http';
import { normalizeBarcode } from '@/server/open-beauty-facts';
import { findByBarcode, toSummary } from '@/server/products';

export const GET = route(async (request, { code }) => {
  const user = await requireUser(request);
  const barcode = normalizeBarcode(code);
  if (!barcode) throw new HttpError(400, 'A barcode has 8 to 14 digits.');
  rateLimit(`barcode:${user.id}`, 60, 60_000);
  return toSummary(await findByBarcode(barcode, user.id));
});
