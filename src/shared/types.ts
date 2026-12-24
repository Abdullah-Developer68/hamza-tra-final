import type { Category, Concern, Sensitivity, SkinType } from './constants';

export type SkinProfile = {
  skinType: SkinType;
  concerns: Concern[];
  sensitivities: Sensitivity[];
  /** Free-text ingredient names the user reacts to. */
  customSensitivities: string[];
};

/** One entry of the ingredient knowledge base. */
export type IngredientInfo = {
  slug: string;
  name: string;
  aliases: string[];
  role: string;
  description: string;
  groups: Sensitivity[];
  /** 0 = rarely irritating, 3 = commonly irritating. */
  irritancy: number;
  mayClog: boolean;
  /** Skin types this ingredient tends to suit poorly. */
  cautionFor: SkinType[];
  helps: Concern[];
};

export type Verdict = 'great' | 'good' | 'caution' | 'poor' | 'avoid' | 'unknown';
export type Rating = 'avoid' | 'caution' | 'good' | 'neutral' | 'unknown';

export type AnalyzedIngredient = {
  position: number;
  /** As printed on the label, with tidy capitals. */
  name: string;
  known: boolean;
  role: string | null;
  description: string | null;
  rating: Rating;
  notes: string[];
};

export type Analysis = {
  verdict: Verdict;
  score: number | null;
  recognized: number;
  total: number;
  confidence: 'high' | 'medium' | 'low';
  sensitivityMatches: { ingredient: string; sensitivity: string }[];
  irritants: { ingredient: string; reason: string; severity: 1 | 2 | 3 }[];
  benefits: { ingredient: string; concerns: Concern[] }[];
  /** Every step that moved the score, so the result can be audited. */
  scoreSteps: { label: string; delta: number }[];
  ingredients: AnalyzedIngredient[];
};

export type Product = {
  id: string;
  barcode: string | null;
  name: string;
  brand: string | null;
  category: Category;
  imageUrl: string | null;
  ingredientsText: string | null;
  source: 'open_beauty_facts' | 'user';
};
export type ProductSummary = Omit<Product, 'ingredientsText'> & { hasIngredients: boolean };

export type User = { id: string; name: string; email: string };
export type Me = {
  user: User;
  profile: SkinProfile | null;
  counts: { checksThisMonth: number; saved: number };
  aiEnabled: boolean;
};
export type Check = {
  id: string;
  product: ProductSummary;
  verdict: Verdict;
  score: number | null;
  checkedAt: string;
};
export type ProductCheck = { product: Product; analysis: Analysis; saved: boolean };
export type Alternative = { product: ProductSummary; verdict: Verdict; score: number; helps: Concern[] };
export type Explanation = { text: string; source: 'ai' | 'rules' };
