import type { RecipeNutrition } from '../types';

function num(v: unknown): number | undefined {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN;
  return Number.isFinite(n) ? n : undefined;
}

export function parseServings(raw: unknown): number | null {
  const n = num(raw);
  return n != null && Number.isInteger(n) && n >= 1 && n <= 100 ? n : null;
}

/** Defensive parse of the API `nutrition` object; null when absent or unusable. */
export function parseNutrition(raw: unknown): RecipeNutrition | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const kcal = num(r.kcal);
  const protein = num(r.protein_g);
  const carbs = num(r.carbs_g);
  const fat = num(r.fat_g);
  if (kcal == null || protein == null || carbs == null || fat == null) return null;
  const out: RecipeNutrition = { kcal, protein_g: protein, carbs_g: carbs, fat_g: fat };
  const fiber = num(r.fiber_g);
  const sugar = num(r.sugar_g);
  const sodium = num(r.sodium_mg);
  if (fiber != null) out.fiber_g = fiber;
  if (sugar != null) out.sugar_g = sugar;
  if (sodium != null) out.sodium_mg = sodium;
  if (r.source === 'llm' || r.source === 'user') out.source = r.source;
  out.updated_at = num(r.updated_at) ?? null;
  return out;
}

export function formatGrams(n: number): string {
  return `${Math.round(n * 10) / 10}`;
}

export type NutritionErrorKind = 'pro_required' | 'signup_required' | 'rate_limited' | 'failed';

/** Map the refresh-endpoint error envelope to a client action. */
export function nutritionErrorKind(res: { code?: string; statusCode?: number }): NutritionErrorKind {
  if (res.code === 'pro_required') return 'pro_required';
  if (res.code === 'signup_required') return 'signup_required';
  if (res.code === 'rate_limited' || res.statusCode === 429) return 'rate_limited';
  return 'failed';
}
