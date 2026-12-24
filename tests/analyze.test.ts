import assert from 'node:assert/strict';
import { test } from 'node:test';

import { INGREDIENTS } from '../src/server/data/ingredients';
import { analyze, buildKnowledgeBase } from '../src/shared/analyze';
import { normalize, parseIngredients } from '../src/shared/parse';
import type { SkinProfile } from '../src/shared/types';

const kb = buildKnowledgeBase(INGREDIENTS);
const profile = (p: Partial<SkinProfile> = {}): SkinProfile => ({
  skinType: 'normal', concerns: [], sensitivities: [], customSensitivities: [], ...p,
});
const names = (text: string) => parseIngredients(text).map((i) => i.label);

test('knowledge base has unique slugs and no alias claimed twice', () => {
  assert.equal(new Set(INGREDIENTS.map((i) => i.slug)).size, INGREDIENTS.length);
  const owner = new Map<string, string>();
  for (const item of INGREDIENTS) {
    for (const key of new Set([item.name, ...item.aliases].map(normalize))) {
      assert.ok(!owner.has(key), `"${key}" is in both ${owner.get(key)} and ${item.name}`);
      owner.set(key, item.name);
    }
  }
});

test('parser handles headers, digits, brackets, percentages and duplicates', () => {
  assert.deepEqual(names('Ingredients: Aqua, 1,2-Hexanediol, Niacinamide 10%, Aqua, Parfum (Fragrance).'), [
    'Aqua', '1,2-Hexanediol', 'Niacinamide', 'Parfum (Fragrance)',
  ]);
  assert.deepEqual(names('Water (Aqua, Eau), Glycerin; Panthenol • Zinc Oxide'), ['Water (Aqua, Eau)', 'Glycerin', 'Panthenol', 'Zinc Oxide']);
  assert.equal(names('Water (Aqua, Glycerin, Panthenol').length, 3, 'unclosed bracket must not swallow the list');
  assert.deepEqual(names(''), []);
});

test('resolves slash, bracket and accented spellings', () => {
  const a = analyze('AQUA/WATER/EAU, Glycérine, PARFUM / FRAGRANCE, CAPRYLIC/CAPRIC TRIGLYCERIDE, Prunus Amygdalus Dulcis (Sweet Almond) Oil', profile(), kb);
  assert.equal(a.recognized, 5);
});

test('a declared sensitivity always means avoid, whatever else is in the product', () => {
  const good = 'Water, Glycerin, Niacinamide, Ceramide NP, Panthenol, Cholesterol';
  const concerns = ['dryness', 'barrier', 'redness'] as const;
  assert.equal(analyze(good, profile({ concerns: [...concerns] }), kb).verdict, 'great');
  const a = analyze(`${good}, Linalool`, profile({ concerns: [...concerns], sensitivities: ['fragrance'] }), kb);
  assert.equal(a.verdict, 'avoid');
  assert.ok(a.score! <= 15);
});

test('catches family members that are not in the knowledge base', () => {
  const cases = [
    ['isothiazolinones', 'Butylisothiazolinone'], ['parabens', 'Isopropylparaben'], ['nuts', 'Corylus Avellana Seed Oil'],
    ['gluten', 'Hydrolyzed Wheat Protein'], ['soy', 'Hydrolyzed Soy Protein'], ['retinoids', 'Retinyl Linoleate'], ['salicylates', 'Salix Alba Bark Extract'],
  ] as const;
  for (const [sensitivity, ingredient] of cases) {
    assert.equal(analyze(`Water, Glycerin, ${ingredient}`, profile({ sensitivities: [sensitivity] }), kb).verdict, 'avoid', ingredient);
  }
});

test('similar names do not trigger the wrong sensitivity', () => {
  const none = (text: string, s: SkinProfile['sensitivities']) =>
    assert.equal(analyze(`Water, Glycerin, ${text}`, profile({ sensitivities: s }), kb).sensitivityMatches.length, 0, text);
  none('Cetearyl Alcohol', ['alcohol']);
  none('Betaine', ['betaine']);
  none('Propanediol', ['propylene_glycol']);
  none('Sodium Cetearyl Sulfate', ['sulfates']);
});

test('custom sensitivities match aliases and whole words only', () => {
  const run = (c: string, text = 'Water, Sodium Hyaluronate, Tocopherol') => analyze(text, profile({ customSensitivities: [c] }), kb).verdict;
  assert.equal(run('Vitamin E'), 'avoid');
  assert.equal(run('hyaluronic acid'), 'avoid');
  assert.notEqual(run('toco'), 'avoid');
});

test('an unreadable or missing label is never reported as a match', () => {
  for (const text of [null, '', 'zzz, qqqq, wwww, Water']) {
    const a = analyze(text, profile(), kb);
    assert.equal(a.verdict, 'unknown');
    assert.equal(a.score, null);
  }
});

test('the same product suits different skin differently', () => {
  const text = 'Water, Alcohol Denat., Salicylic Acid, Glycerin, Fragrance';
  const oily = analyze(text, profile({ skinType: 'oily', concerns: ['acne', 'oiliness'] }), kb);
  const sensitive = analyze(text, profile({ skinType: 'sensitive', concerns: ['redness'] }), kb);
  assert.ok(oily.score! > sensitive.score! + 20, `${oily.score} vs ${sensitive.score}`);
});

test('listed steps add up to the score', () => {
  const a = analyze('Water, Glycerin, Phenoxyethanol, Parfum, Linalool, Menthol', profile({ skinType: 'sensitive', concerns: ['dryness'] }), kb);
  assert.equal(a.scoreSteps.reduce((s, x) => s + x.delta, 0), a.score);
});
