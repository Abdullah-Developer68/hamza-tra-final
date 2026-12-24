/** Vocabulary shared by the app, the API and the scoring engine. Keys are stored in the database. */

export const SKIN_TYPES = {
  normal: { label: 'Normal', hint: 'Balanced, rarely reacts' },
  dry: { label: 'Dry', hint: 'Feels tight or flaky' },
  oily: { label: 'Oily', hint: 'Shiny by midday' },
  combination: { label: 'Combination', hint: 'Oily T-zone, drier cheeks' },
  sensitive: { label: 'Sensitive', hint: 'Stings, flushes or reacts easily' },
} as const;
export type SkinType = keyof typeof SKIN_TYPES;

export const CONCERNS = {
  acne: 'Breakouts',
  dryness: 'Dryness',
  redness: 'Redness',
  dark_spots: 'Dark spots',
  aging: 'Fine lines',
  oiliness: 'Excess oil',
  dullness: 'Dullness',
  texture: 'Rough texture',
  barrier: 'Weak skin barrier',
} as const;
export type Concern = keyof typeof CONCERNS;

export const SENSITIVITIES = {
  fragrance: { label: 'Fragrance', hint: 'Parfum and scent allergens such as linalool' },
  essential_oils: { label: 'Essential oils', hint: 'Lavender, tea tree, citrus peel' },
  isothiazolinones: { label: 'Isothiazolinones', hint: 'MI and MCI preservatives' },
  formaldehyde: { label: 'Formaldehyde releasers', hint: 'DMDM hydantoin and similar' },
  parabens: { label: 'Parabens', hint: 'Methylparaben, propylparaben' },
  sulfates: { label: 'Sulfate cleansers', hint: 'SLS and SLES' },
  alcohol: { label: 'Drying alcohols', hint: 'Alcohol denat., ethanol' },
  propylene_glycol: { label: 'Propylene glycol', hint: 'Common solvent and humectant' },
  lanolin: { label: 'Lanolin', hint: 'Wool wax and wool alcohols' },
  bee: { label: 'Bee products', hint: 'Beeswax, honey, propolis' },
  nuts: { label: 'Tree nuts', hint: 'Almond, macadamia, shea, argan' },
  soy: { label: 'Soy', hint: 'Soybean oil and extracts' },
  gluten: { label: 'Wheat, barley, oat', hint: 'Grain-derived ingredients' },
  coconut: { label: 'Coconut', hint: 'Coconut oil and named coco- ingredients' },
  betaine: { label: 'Cocamidopropyl betaine', hint: 'Foaming agent in washes' },
  salicylates: { label: 'Salicylates', hint: 'Salicylic acid and related' },
  retinoids: { label: 'Retinoids', hint: 'Retinol, retinal, retinyl esters' },
  uv_filters: { label: 'Chemical UV filters', hint: 'Avobenzone, octocrylene and similar' },
} as const;
export type Sensitivity = keyof typeof SENSITIVITIES;

export const CATEGORIES = {
  cleanser: 'Cleansers',
  moisturizer: 'Moisturizers',
  sunscreen: 'Sunscreens',
  serum: 'Serums',
  exfoliant: 'Exfoliants',
  toner: 'Toners',
  body: 'Body care',
  hand: 'Hand care',
  lip: 'Lip care',
  eye: 'Eye care',
  mask: 'Masks',
  hair: 'Hair care',
  deodorant: 'Deodorants',
  other: 'Other',
} as const;
export type Category = keyof typeof CATEGORIES;

const keys = <T extends object>(o: T) => Object.keys(o) as [keyof T & string, ...(keyof T & string)[]];
export const SKIN_TYPE_KEYS = keys(SKIN_TYPES);
export const CONCERN_KEYS = keys(CONCERNS);
export const SENSITIVITY_KEYS = keys(SENSITIVITIES);
export const CATEGORY_KEYS = keys(CATEGORIES);

export const DISCLAIMER =
  'DermaWise supports informed decisions. It cannot guarantee a product will never irritate your skin, and it does not replace advice from a dermatologist.';
