/**
 * The compatibility engine. Pure and deterministic: the same label and profile always give the
 * same result, and every score change is recorded in `scoreSteps`. AI is never involved here.
 */
import { CONCERNS, SENSITIVITIES, SKIN_TYPES, type Concern, type Sensitivity } from './constants';
import { normalize, parseIngredients } from './parse';
import type { Analysis, AnalyzedIngredient, IngredientInfo, SkinProfile, Verdict } from './types';

export type KnowledgeBase = Map<string, IngredientInfo>;

export function buildKnowledgeBase(items: IngredientInfo[]): KnowledgeBase {
  const kb: KnowledgeBase = new Map();
  for (const item of items) {
    for (const key of [item.name, ...item.aliases]) kb.set(normalize(key), item);
  }
  return kb;
}

/** Catches family members the knowledge base does not list one by one. Errs towards warning. */
const FAMILY_PATTERNS: [Sensitivity, RegExp][] = [
  ['fragrance', /\b(parfum|perfume|fragrance|aroma|linalool|limonene|citronellol|geraniol|eugenol|coumarin|citral|farnesol|ionone|cinnamal|hydroxycitronellal)\b/],
  ['essential_oils', /\b(lavandula|lavender|melaleuca|tea tree|eucalyptus|mentha|peppermint|rosmarinus|pelargonium|cananga|ylang|citrus [a-z ]*(peel )?oil|essential oil)\b/],
  ['isothiazolinones', /isothiazolinone/],
  ['formaldehyde', /\b(formaldehyde|formalin|dmdm hydantoin|quaternium-15|(imid|diaz)olidinyl urea|bronopol|2-bromo-2-nitropropane|sodium hydroxymethylglycinate)\b/],
  ['parabens', /paraben/],
  ['sulfates', /\b(lauryl|laureth|coco|myreth|trideceth) sulfate\b/],
  ['alcohol', /^(alcohol|alcool|ethanol|sd alcohol.*|alcohol denat|alcool denat|denatured alcohol|isopropyl alcohol)$/],
  ['propylene_glycol', /^propylene glycol$/],
  ['lanolin', /lanolin|\bwool (wax|alcohol|fat)/],
  ['bee', /\b(cera alba|beeswax|propolis|honey|mel|royal jelly|cire d abeille)\b/],
  ['nuts', /\b(prunus amygdalus|almond|macadamia|corylus|hazelnut|juglans|walnut|anacardium|cashew|pistacia|bertholletia|argania|argan|butyrospermum|shea)\b/],
  ['soy', /\b(glycine soja|glycine max|soy|soja|soybean)\b/],
  ['gluten', /\b(triticum|wheat|hordeum|barley|avena|oat|secale|gluten)\b/],
  ['coconut', /\b(cocos nucifera|coconut|coco)\b/],
  ['betaine', /cocamidopropyl betaine/],
  ['salicylates', /salicyl|\b(willow|salix)\b/],
  ['retinoids', /\b(retinol|retinal|retinaldehyde|retinyl|tretinoin|adapalene|retinoate)\b/],
  ['uv_filters', /\b(avobenzone|butyl methoxydibenzoylmethane|octocrylene|homosalate|oxybenzone|benzophenone-[1-9]|octinoxate|ethylhexyl methoxycinnamate|octisalate|ethylhexyl salicylate|ethylhexyl triazone|drometrizole|bemotrizinol|bis-ethylhexyloxyphenol|bisoctrizole|methylene bis-benzotriazolyl|phenylbenzimidazole|enzacamene)\b/],
];

/** Labels are often printed in one case; "NIACINAMIDE" and "niacinamide" both read better as "Niacinamide". */
const tidy = (raw: string) => {
  const label = raw.replace(/\s+\)/g, ')');
  return label === label.toUpperCase() || label === label.toLowerCase()
    ? label.toLowerCase().replace(/(^|[\s/(-])(\p{L})/gu, (_, before: string, letter: string) => before + letter.toUpperCase())
    : label;
};

const BASE_SCORE = 75;
const IRRITANCY_COST = { 1: 2, 2: 6, 3: 10 } as const;

export function analyze(ingredientsText: string | null, profile: SkinProfile, kb: KnowledgeBase): Analysis {
  const parsed = parseIngredients(ingredientsText);
  const sensitive =
    profile.skinType === 'sensitive' || profile.concerns.includes('redness') || profile.concerns.includes('barrier');
  const clogProne =
    profile.skinType === 'oily' || profile.concerns.includes('acne') || profile.concerns.includes('oiliness');
  const custom = profile.customSensitivities.map((c) => ({ raw: c, key: normalize(c) })).filter((c) => c.key.length > 1);

  const matches: Analysis['sensitivityMatches'] = [];
  const irritants: (Analysis['irritants'][number] & { cost: number; fragrance: boolean })[] = [];
  const benefits: Analysis['benefits'] = [];
  const clogging: string[] = [];
  const mismatched: string[] = [];
  // One entry per ingredient: three ceramides are one benefit, not three.
  const counted = new Set<string>();
  let recognized = 0;

  const ingredients = parsed.map((item, index): AnalyzedIngredient => {
    const info = item.keys.map((k) => kb.get(k)).find(Boolean);
    if (info) recognized++;
    const name = tidy(item.label);
    const first = info ? !counted.has(info.slug) : false;
    if (info) counted.add(info.slug);
    const notes: string[] = [];
    let rating: AnalyzedIngredient['rating'] = info ? 'neutral' : 'unknown';

    const families = new Set<Sensitivity>(info?.groups);
    for (const [family, pattern] of FAMILY_PATTERNS) {
      if (item.keys.some((k) => pattern.test(k))) families.add(family);
    }

    if (info) {
      const helps = info.helps.filter((c) => profile.concerns.includes(c));
      if (helps.length) {
        if (first) benefits.push({ ingredient: name, concerns: helps });
        notes.push(`Often used for ${helps.map((c) => CONCERNS[c].toLowerCase()).join(', ')}`);
        rating = 'good';
      }
      if (info.irritancy > 0) {
        const severity = info.irritancy as 1 | 2 | 3;
        // Labels run from most to least; the tail of a long list is usually present in traces.
        const trace = parsed.length > 8 && index > parsed.length * 0.6;
        const cost = IRRITANCY_COST[severity] * (sensitive ? 2 : 1) * (trace ? 0.5 : 1);
        const reason =
          severity === 3 ? 'Commonly irritating' : severity === 2 ? 'Can irritate some people' : 'Occasionally irritating';
        if (first || families.has('fragrance')) irritants.push({ ingredient: name, reason, severity, cost, fragrance: families.has('fragrance') });
        notes.push(reason);
        if (severity > 1 || sensitive) rating = 'caution';
      }
      if (info.mayClog && clogProne) {
        if (first) clogging.push(name);
        notes.push('Rich ingredient that may feel heavy on breakout-prone skin');
        rating = 'caution';
      }
      if (info.cautionFor.includes(profile.skinType)) {
        if (first) mismatched.push(name);
        notes.push(`Often a poor fit for ${SKIN_TYPES[profile.skinType].label.toLowerCase()} skin`);
        rating = 'caution';
      }
    }

    const hits: string[] = profile.sensitivities.filter((s) => families.has(s)).map((s) => SENSITIVITIES[s].label);
    const spellings = [...item.keys, ...(info ? [info.name, ...info.aliases].map(normalize) : [])];
    for (const c of custom) {
      if (spellings.some((k) => ` ${k.replace(/\//g, ' ')} `.includes(` ${c.key.replace(/\//g, ' ')} `))) hits.push(c.raw);
    }
    if (hits.length) {
      rating = 'avoid';
      notes.unshift(`Matches your sensitivity: ${hits.join(', ')}`);
      for (const sensitivity of hits) matches.push({ ingredient: name, sensitivity });
    }

    return {
      position: index + 1,
      name,
      known: Boolean(info),
      role: info?.role ?? null,
      description: info?.description ?? null,
      rating,
      notes,
    };
  });

  const steps: Analysis['scoreSteps'] = [{ label: 'Starting point', delta: BASE_SCORE }];
  const step = (label: string, delta: number) => {
    const rounded = Math.round(delta);
    if (rounded !== 0) steps.push({ label, delta: rounded });
  };

  const helped = new Set<Concern>(benefits.flatMap((b) => b.concerns));
  for (const concern of helped) {
    const count = benefits.filter((b) => b.concerns.includes(concern)).length;
    step(`Supports your goal: ${CONCERNS[concern].toLowerCase()}`, Math.min(4 + count * 2, 10));
  }
  // Scent allergens are listed one by one on EU labels but come from one perfume: count them once.
  const scent = irritants.filter((i) => i.fragrance);
  if (scent.length) step('Contains fragrance', -Math.max(...scent.map((i) => i.cost)));
  for (const i of irritants.filter((x) => !x.fragrance)) step(`${i.ingredient}: ${i.reason.toLowerCase()}`, -i.cost);
  if (clogging.length) step('Rich ingredients on breakout-prone skin', -Math.min(clogging.length * 5, 15));
  if (mismatched.length) {
    step(`Less suited to ${SKIN_TYPES[profile.skinType].label.toLowerCase()} skin`, -Math.min(mismatched.length * 5, 15));
  }

  let score: number | null = Math.max(5, Math.min(98, steps.reduce((sum, s) => sum + s.delta, 0)));
  const total = parsed.length;
  const coverage = total ? recognized / total : 0;

  let verdict: Verdict;
  if (matches.length) {
    const capped = Math.min(score, 15);
    step('Contains something you told us to avoid', capped - score);
    score = capped;
    verdict = 'avoid';
  } else if (total === 0 || coverage < 0.4) {
    score = null;
    verdict = 'unknown';
  } else {
    verdict = score >= 80 ? 'great' : score >= 60 ? 'good' : score >= 40 ? 'caution' : 'poor';
  }

  return {
    verdict,
    score,
    recognized,
    total,
    confidence: coverage >= 0.8 ? 'high' : coverage >= 0.6 ? 'medium' : 'low',
    sensitivityMatches: matches,
    irritants: irritants
      .map(({ ingredient, reason, severity }) => ({ ingredient, reason, severity }))
      .sort((a, b) => b.severity - a.severity),
    benefits,
    scoreSteps: score === null ? [] : steps,
    ingredients,
  };
}
