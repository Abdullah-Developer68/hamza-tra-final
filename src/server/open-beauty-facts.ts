/** Client for Open Beauty Facts, a free, community-run cosmetics database (ODbL licence). */
import type { Category } from '../shared/constants';

const BASE = 'https://world.openbeautyfacts.org';
const FIELDS = 'code,product_name,product_name_en,brands,ingredients_text,ingredients_text_en,categories_tags,image_front_url';

type RawProduct = {
  code?: string;
  product_name?: string;
  product_name_en?: string;
  brands?: string;
  ingredients_text?: string;
  ingredients_text_en?: string;
  categories_tags?: string[];
  image_front_url?: string;
};

export type ImportedProduct = {
  barcode: string;
  name: string;
  brand: string | null;
  category: Category;
  imageUrl: string | null;
  ingredientsText: string | null;
};

/** UPC-A, EAN-13 and zero-padded GTIN-14 spellings of one barcode all become the same string. */
export function normalizeBarcode(code: string): string | null {
  const digits = code.replace(/[\s-]/g, '');
  if (!/^\d{8,14}$/.test(digits)) return null;
  if (digits.length === 8) return digits;
  return digits.replace(/^0+/, '').padStart(13, '0');
}

// First match wins, so the specific product types come before the general ones.
const CATEGORY_RULES: [Category, RegExp][] = [
  ['hair', /shampoo|shampooing|conditioner|hair|cheveux|capelli|cabello|haar/],
  ['deodorant', /deodorant|déodorant|desodorante|antiperspirant|anti-perspirant|roll-on/],
  ['sunscreen', /sunscreen|suncare|sun-protection|sun protect|solaire|solar|sonnen|zonnebrand|\bspf|anthelios|photoderm|uvmune|\bsun\b/],
  ['lip', /\blips?\b|lèvres|lippen|labial|labello/],
  ['eye', /\beye|contour des yeux|\bogen|\bojos|\bolhos|augen/],
  ['mask', /\bmask|masque|masker|mascarilla|maske/],
  ['hand', /\bhands?\b|hand-cream|\bmains\b|\bmanos\b|handcreme/],
  ['exfoliant', /exfoliant|exfoliat|peeling|scrub|gommage|\baha\b|\bbha\b|glycolic|direct acid/],
  ['serum', /serum|sérum|siero|ampoule|niacinamide 10|hyaluronic acid 2/],
  ['cleanser', /cleans|nettoyant|reinig|micell|face wash|facial wash|wash|démaquill|makeup remover|limpiador|foaming|moussant|schuim|\bgel douche|shower|douche|soap|savon|syndet|detergente/],
  ['toner', /\btoner|tonique|tonic|lotion tonique|essence/],
  ['body', /\bbody|corps|\bcorpo|körper|corporal|lichaam/],
  ['moisturizer', /moistur|hydrat|crème|creme|cream|crema|krem|lotion|baume|balm|lait|milk|melk|milch|emulsion|soin/],
];

export function inferCategory(name: string, tags: string[] = []): Category {
  const rules = (text: string) => CATEGORY_RULES.find(([, pattern]) => pattern.test(text))?.[0];
  return rules(name.toLowerCase()) ?? rules(tags.join(' ').toLowerCase().replace(/open-beauty-facts/g, '')) ?? 'other';
}

const ENTITIES: Record<string, string> = { quot: '"', amp: '&', lt: '<', gt: '>', apos: "'", '#39': "'", nbsp: ' ' };
const clean = (text = '') => text.replace(/&(#39|[a-z]+);/g, (m, name) => ENTITIES[name] ?? m).replace(/\s+/g, ' ').trim();
/** Volunteers sometimes scan a web address or serial number into the name field. */
const looksLikeName = (name: string) => /\p{L}{3}/u.test(name) && !/^(www\.|https?:)/i.test(name) && !/\d{6}/.test(name);

export function toProduct(raw: RawProduct): ImportedProduct | null {
  const barcode = normalizeBarcode(raw.code ?? '');
  const name = clean(raw.product_name_en || raw.product_name);
  if (!barcode || !looksLikeName(name)) return null;
  const image = raw.image_front_url ?? '';
  return {
    barcode,
    name: name.slice(0, 160),
    brand: clean(raw.brands?.split(',')[0]).slice(0, 80) || null,
    category: inferCategory(name, raw.categories_tags),
    imageUrl: image.startsWith('https://images.openbeautyfacts.org/') ? image : null,
    ingredientsText: clean((raw.ingredients_text_en || raw.ingredients_text)?.replace(/\n+/g, ', ')).slice(0, 6000) || null,
  };
}

async function get(path: string): Promise<any> {
  const response = await fetch(BASE + path, {
    headers: { 'User-Agent': 'DermaWise/1.0' },
    signal: AbortSignal.timeout(10_000),
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Open Beauty Facts answered ${response.status}`);
  return response.json();
}

export async function fetchByBarcode(barcode: string): Promise<ImportedProduct | null> {
  const data = await get(`/api/v2/product/${barcode}.json?fields=${FIELDS}`);
  return data?.status === 1 && data.product ? toProduct({ ...data.product, code: barcode }) : null;
}

/** Only products with a usable ingredient list, since the rest cannot be analyzed. */
export async function searchRemote(query: string): Promise<ImportedProduct[]> {
  const params = new URLSearchParams({ search_terms: query, json: '1', page_size: '30', sort_by: 'unique_scans_n', fields: FIELDS });
  const data = await get(`/cgi/search.pl?${params}`);
  return ((data?.products ?? []) as RawProduct[])
    .map(toProduct)
    .filter((p): p is ImportedProduct => p !== null && (p.ingredientsText?.length ?? 0) > 40);
}
