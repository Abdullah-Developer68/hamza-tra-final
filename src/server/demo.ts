import { randomBytes } from 'node:crypto';

import { eq, inArray } from 'drizzle-orm';

import { hashPassword } from './auth';
import { getDb, products, savedProducts, skinProfiles, users } from './db';
import { HttpError } from './http';
import { analyzeFor, recordCheck } from './products';

/** Reserved in sign-up, so nobody can register it and be handed to demo visitors. */
export const DEMO_EMAIL = 'demo@example.com';

const PROFILE = {
  skinType: 'sensitive' as const,
  concerns: ['dryness' as const, 'redness' as const],
  sensitivities: ['fragrance' as const],
  customSensitivities: ['Lanolin'],
};
/** Starter products, oldest check first: one to avoid, one to use with care, a good match and a great one. */
const BARCODES = ['3574661554280', '3606000512238', '3401345935571', '3337875598750'];

/**
 * Finds the demo account, creating it with sample data the first time or after someone deleted it.
 * It is an ordinary account in every other way, shared by everyone who opens the demo.
 */
export async function getDemoUserId(): Promise<string> {
  const db = getDb();
  const find = async () => (await db.select({ id: users.id }).from(users).where(eq(users.email, DEMO_EMAIL)))[0]?.id;
  const existing = await find();
  if (existing) return existing;

  // The password is random and never shown: the demo button is the only way in.
  const passwordHash = await hashPassword(randomBytes(32).toString('hex'));
  const samples = await db.select().from(products).where(inArray(products.barcode, BARCODES));
  const created = await db.transaction(async (tx) => {
    const [user] = await tx.insert(users).values({ name: 'Demo User', email: DEMO_EMAIL, passwordHash }).onConflictDoNothing().returning({ id: users.id });
    if (!user) return null;
    await tx.insert(skinProfiles).values({ userId: user.id, ...PROFILE });
    if (samples.length) await tx.insert(savedProducts).values(samples.map((p) => ({ userId: user.id, productId: p.id })));
    return user.id;
  });
  if (created) {
    for (const barcode of BARCODES) {
      const row = samples.find((p) => p.barcode === barcode && !p.createdBy);
      if (row) await recordCheck(created, row.id, await analyzeFor(row, PROFILE));
    }
    return created;
  }
  // Someone else opened the demo at the same moment and created it first.
  const other = await find();
  if (!other) throw new HttpError(503, 'The demo is not available right now. Please try again.');
  return other;
}
