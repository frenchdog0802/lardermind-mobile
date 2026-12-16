import { parseNutrition, parseServings, nutritionErrorKind, formatGrams } from '../../utils/nutrition';
import { normalizeRecipe } from '../../contexts/pantryContext';
import { serializeRecipePayload } from '../../utils/recipePayload';

const recipeFixture = {
  id: '293d4fbe',
  folder_id: 'f1',
  meal_name: 'Egg fried rice',
  instructions: ['Cook the rice', 'Fry with egg'],
  ingredients: [{ name: 'Egg', quantity: 4, unit: 'pcs' }],
  image: null,
  servings: 2,
  nutrition: {
    kcal: 520,
    protein_g: 31.3,
    carbs_g: 48,
    fat_g: 22,
    fiber_g: 6,
    sodium_mg: 740,
    source: 'llm',
    updated_at: 1797425720,
  },
};

describe('nutrition parsing', () => {
  it('parses the contract fixture; optional keys stay absent', () => {
    const n = parseNutrition(recipeFixture.nutrition)!;
    expect(n.kcal).toBe(520);
    expect(n.fiber_g).toBe(6);
    expect('sugar_g' in n).toBe(false);
    expect(n.source).toBe('llm');
  });

  it('returns null for null / incomplete data', () => {
    expect(parseNutrition(null)).toBeNull();
    expect(parseNutrition({ kcal: 100 })).toBeNull();
  });

  it('validates servings', () => {
    expect(parseServings(2)).toBe(2);
    expect(parseServings(0)).toBeNull();
    expect(parseServings(null)).toBeNull();
    expect(parseServings(101)).toBeNull();
  });

  it('formats grams to one decimal', () => {
    expect(formatGrams(31.3)).toBe('31.3');
    expect(formatGrams(48)).toBe('48');
  });
});

describe('normalizeRecipe nutrition fields', () => {
  it('keeps servings + nutrition when present', () => {
    const r = normalizeRecipe(recipeFixture);
    expect(r.servings).toBe(2);
    expect(r.nutrition?.protein_g).toBe(31.3);
  });

  it('leaves both keys undefined for an older backend (panel hidden)', () => {
    const { servings: _s, nutrition: _n, ...old } = recipeFixture;
    const r = normalizeRecipe(old);
    expect(r.servings).toBeUndefined();
    expect(r.nutrition).toBeUndefined();
  });

  it('maps explicit null nutrition to null', () => {
    const r = normalizeRecipe({ ...recipeFixture, nutrition: null });
    expect(r.nutrition).toBeNull();
  });
});

describe('edit payload', () => {
  it('never resends stored nutrition/servings (so server invalidation applies)', () => {
    const payload = serializeRecipePayload(normalizeRecipe(recipeFixture));
    expect(payload).not.toHaveProperty('nutrition');
    expect(payload).not.toHaveProperty('servings');
  });
});

describe('nutritionErrorKind', () => {
  it('maps contract error codes', () => {
    expect(nutritionErrorKind({ code: 'pro_required', statusCode: 403 })).toBe('pro_required');
    expect(nutritionErrorKind({ code: 'signup_required', statusCode: 403 })).toBe('signup_required');
    expect(nutritionErrorKind({ code: 'rate_limited', statusCode: 429 })).toBe('rate_limited');
    expect(nutritionErrorKind({ code: 'nutrition_estimate_failed', statusCode: 502 })).toBe('failed');
    expect(nutritionErrorKind({})).toBe('failed');
  });
});
