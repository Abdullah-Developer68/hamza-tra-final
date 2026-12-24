/**
 * Rebuilds src/server/data/products.json from saved Open Beauty Facts search responses.
 * Usage: npx tsx scripts/build-catalog.ts <folder of *.json responses>
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { INGREDIENTS } from '../src/server/data/ingredients';
import { toProduct, type ImportedProduct } from '../src/server/open-beauty-facts';
import { analyze, buildKnowledgeBase } from '../src/shared/analyze';

const folder = process.argv[2];
if (!folder) throw new Error('Pass the folder that holds the saved responses.');
const kb = buildKnowledgeBase(INGREDIENTS);
const profile = { skinType: 'normal' as const, concerns: [], sensitivities: [], customSensitivities: [] };
const kept = new Map<string, ImportedProduct>();
const missed = new Map<string, number>();
let seen = 0;
for (const file of readdirSync(folder).filter((f) => f.endsWith('.json'))) {
  for (const raw of JSON.parse(readFileSync(join(folder, file), 'utf8')).products) {
    const product = toProduct(raw);
    if (!product?.ingredientsText || !product.brand) continue;
    seen++;
    const result = analyze(product.ingredientsText, profile, kb);
    for (const i of result.ingredients) if (!i.known) missed.set(i.name.toLowerCase(), (missed.get(i.name.toLowerCase()) ?? 0) + 1);
    // Keep complete labels we can read well, so the starter catalog gives dependable results.
    if (result.total >= 5 && result.recognized / result.total >= 0.7) kept.set(product.barcode, product);
  }
}
const list = [...kept.values()].sort((a, b) => a.brand!.localeCompare(b.brand!) || a.name.localeCompare(b.name));
writeFileSync(join(import.meta.dirname, '../src/server/data/products.json'), `${JSON.stringify(list, null, 1)}\n`);
console.log(`Kept ${list.length} of ${seen}`, Object.entries(Object.groupBy(list, (p) => p.category)).map(([k, v]) => `${k}:${v!.length}`).join(' '));
console.log('Most common unrecognized:', [...missed].sort((a, b) => b[1] - a[1]).slice(0, 60).map(([k, n]) => `${k}:${n}`).join(' | '));
