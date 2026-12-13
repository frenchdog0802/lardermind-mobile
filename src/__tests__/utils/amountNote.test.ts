import { isVagueAmount, normalizeIngredientRow, resolveAmount, splitNameNote } from '../../utils/amountNote';
import { serializeRecipePayload } from '../../utils/recipePayload';

describe('amountNote', () => {
    it('splits legacy suffixes', () => {
        expect(splitNameNote('black pepper（少許）')).toEqual({ name: 'black pepper', note: '少許' });
        expect(splitNameNote('salt (a pinch)')).toEqual({ name: 'salt', note: 'a pinch' });
        expect(splitNameNote('salt')).toEqual({ name: 'salt' });
    });

    it('resolves vague rows and leaves real quantities alone', () => {
        expect(resolveAmount({ name: 'black pepper（少許）', quantity: 0, unit: '' })).toEqual({
            name: 'black pepper',
            note: '少許',
        });
        expect(isVagueAmount({ name: 'salt', quantity: 0, unit: '', amount_note: '適量' })).toBe(true);
        expect(isVagueAmount({ name: 'salt (fine)', quantity: 2, unit: 'g' })).toBe(false);
        expect(isVagueAmount({ name: 'salt', quantity: 1, unit: 'g' })).toBe(false);
    });

    it('tolerates missing amount_note', () => {
        const row = { name: 'egg', quantity: 2, unit: 'pcs' };
        expect(normalizeIngredientRow(row)).toBe(row);
    });

    it('saves vague rows with clean name, quantity 0 and empty unit', () => {
        const payload = serializeRecipePayload({
            meal_name: 'X',
            ingredients: [{ name: 'black pepper（少許）', quantity: 0, unit: '', amount_note: '少許' }],
        });
        expect(payload.ingredients).toEqual([
            { name: 'black pepper', quantity: 0, unit: '', amount_note: '少許', ingredient_id: undefined },
        ]);
    });
});

describe('amountNote repeated suffixes', () => {
    it('strips repeated and zero suffixes idempotently', () => {
        const once = resolveAmount({ name: 'black pepper（少許） (0)', quantity: 0, unit: '' });
        expect(once).toEqual({ name: 'black pepper', note: '少許' });
        expect(resolveAmount({ name: once.name, quantity: 0, amount_note: once.note })).toEqual(once);
        expect(resolveAmount({ name: 'salt (a pinch) (a pinch)', quantity: 0 })).toEqual({ name: 'salt', note: 'a pinch' });
        expect(resolveAmount({ name: 'salt (0)', quantity: 0, amount_note: 'to taste' })).toEqual({ name: 'salt', note: 'to taste' });
    });
});
