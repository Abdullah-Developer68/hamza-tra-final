import { and, eq, ilike, isNull, or, sql } from 'drizzle-orm';

import { analyze, buildKnowledgeBase, type KnowledgeBase } from '../shared/analyze';
import type { Category } from '../shared/constants';
import type { Alternative, Analysis, Product, ProductSummary, SkinProfile } from '../shared/types';
import { checks, getDb, ingredients, products, skinProfiles } from './db';
import { HttpError } from './http';
import { fetchByBarcode, searchRemote, type ImportedProduct } from './open-beauty-facts';

type Row = typeof products.$inferSelect;

export const toProduct = (row: Row): Product => ({
  id: row.id, barcode: row.barcode, name: row.name, brand: row.brand, category: row.category,
  imageUrl: row.imageUrl, ingredientsText: row.ingredientsText, source: row.source,
});
export const toSummary = (row: Row): ProductSummary => {
  const { ingredientsText, ...rest } = toProduct(row);
  return { ...rest, hasIngredients: Boolean(ingredientsText) };
};

/** Shared catalog products plus the ones this user typed in. */
export const visibleTo = (userId: string) => or(isNull(products.createdBy), eq(products.createdBy, userId));

export async function getProfile(userId: string): Promise<SkinProfile | null> {
  const [row] = await getDb().select().from(skinProfiles).where(eq(skinProfiles.userId, userId));
  return row
    ? { skinType: row.skinType, concerns: row.concerns, sensitivities: row.sensitivities, customSensitivities: row.customSensitivities }
    : null;
}

export async function requireProfile(userId: string): Promise<SkinProfile> {
  const profile = await getProfile(userId);
  if (!profile) throw new HttpError(409, 'Set up your skin profile first.');
  return profile;
}

export async function getProductRow(id: string, userId: string): Promise<Row> {
  const [row] = await getDb().select().from(products).where(and(eq(products.id, id), visibleTo(userId)));
  if (!row) throw new HttpError(404, 'We could not find that product.');
  return row;
}

let cached: { kb: KnowledgeBase; loadedAt: number } | null = null;
export async function getKnowledgeBase(): Promise<KnowledgeBase> {
  if (!cached || Date.now() - cached.loadedAt > 5 * 60_000) {
    const rows = await getDb().select().from(ingredients);
    if (!rows.length) throw new Error('The ingredients table is empty. Run `npm run db:seed`.');
    cached = { kb: buildKnowledgeBase(rows), loadedAt: Date.now() };
  }
  return cached.kb;
}

export async function analyzeFor(row: Row, profile: SkinProfile): Promise<Analysis> {
  return analyze(row.ingredientsText, profile, await getKnowledgeBase());
}

/** Adds products to the shared catalog. A blank field never overwrites one we already have. */
export async function importProducts(items: ImportedProduct[]): Promise<Row[]> {
  const unique = [...new Map(items.map((i) => [i.barcode, i])).values()];
  if (!unique.length) return [];
  return getDb()
    .insert(products)
    .values(unique.map((i) => ({ ...i, source: 'open_beauty_facts' as const })))
    .onConflictDoUpdate({
      target: products.barcode,
      targetWhere: isNull(products.createdBy),
      set: {
        name: sql`excluded.name`,
        ingredientsText: sql`coalesce(excluded.ingredients_text, ${products.ingredientsText})`,
        imageUrl: sql`coalesce(excluded.image_url, ${products.imageUrl})`,
      },
    })
    .returning();
}

export async function findByBarcode(barcode: string, userId: string): Promise<Row> {
  const rows = await getDb().select().from(products).where(and(eq(products.barcode, barcode), visibleTo(userId)));
  // A list the user typed in themselves beats a shared entry that has none.
  const local = rows.find((r) => r.createdBy === userId) ?? rows[0];
  if (local?.ingredientsText) return local;

  let remote: ImportedProduct | null = null;
  try {
    remote = await fetchByBarcode(barcode);
  } catch (error) {
    console.warn('Barcode lookup failed:', error);
    if (!local) throw new HttpError(503, 'The product database is not responding. Try again, or enter the ingredients yourself.');
  }
  const [imported] = remote ? await importProducts([remote]) : [];
  const found = imported ?? local;
  if (!found) throw new HttpError(404, 'This product is not in the database yet.');
  return found;
}

export async function searchProducts(query: string, category: Category | null, userId: string): Promise<ProductSummary[]> {
  const words = query.split(/\s+/).filter(Boolean).slice(0, 6);
  const run = () =>
    getDb()
      .select()
      .from(products)
      .where(
        and(
          visibleTo(userId),
          category ? eq(products.category, category) : undefined,
          ...words.map((w) => {
            const pattern = `%${w.replace(/[\\%_]/g, '\\$&')}%`;
            return or(ilike(products.name, pattern), ilike(products.brand, pattern));
          }),
        ),
      )
      .orderBy(sql`${products.ingredientsText} is null`, products.brand, products.name)
      .limit(40);

  let rows = await run();
  if (rows.length < 6 && query.length >= 3) {
    try {
      if ((await importProducts(await searchRemote(query))).length) rows = await run();
    } catch (error) {
      // The local catalog still works when Open Beauty Facts is slow or down.
      console.warn('Remote search failed:', error);
    }
  }
  return rows.map(toSummary);
}

/** Better-scoring products of the same type. Ranked by compatibility only, never by sponsorship. */
export async function findAlternatives(row: Row, userId: string): Promise<Alternative[]> {
  const profile = await requireProfile(userId);
  const kb = await getKnowledgeBase();
  const current = analyze(row.ingredientsText, profile, kb).score ?? 0;
  const candidates = await getDb()
    .select()
    .from(products)
    .where(and(visibleTo(userId), eq(products.category, row.category), sql`${products.ingredientsText} is not null`, sql`${products.id} <> ${row.id}`))
    .limit(300);

  return candidates
    .map((candidate) => ({ candidate, analysis: analyze(candidate.ingredientsText, profile, kb) }))
    .filter(({ analysis: a }) => (a.verdict === 'great' || a.verdict === 'good') && a.confidence !== 'low' && a.score! > current)
    .sort((a, b) => b.analysis.score! - a.analysis.score! || b.analysis.recognized - a.analysis.recognized)
    .slice(0, 6)
    .map(({ candidate, analysis: a }) => ({
      product: toSummary(candidate),
      verdict: a.verdict,
      score: a.score!,
      helps: [...new Set(a.benefits.flatMap((b) => b.concerns))],
    }));
}

/**
 * Logs a check. Reopening the same product within a day updates the entry instead of repeating it.
 * One statement, because every round trip to a distant database region is noticeable.
 */
export async function recordCheck(userId: string, productId: string, { verdict, score }: Analysis) {
  await getDb().execute(sql`
    with updated as (
      update ${checks} set verdict = ${verdict}, score = ${score}, checked_at = now()
      where id = (
        select id from ${checks}
        where user_id = ${userId} and product_id = ${productId} and checked_at > now() - interval '1 day'
        order by checked_at desc limit 1
      )
      returning id
    )
    insert into ${checks} (user_id, product_id, verdict, score)
    select ${userId}::uuid, ${productId}::uuid, ${verdict}, ${score}::smallint
    where not exists (select 1 from updated)`);
}
