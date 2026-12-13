import {
    buyableShortages,
    isShortageOnList,
    shortageNames,
    shortagesNotOnList,
    shortagesOnList,
} from '../../utils/shortages';

const s = (o: Partial<Parameters<typeof isShortageOnList>[0]>) => ({ name: 'x', needed: 1, available: 0, unit: 'g', ...o });
const row = (name: string, quantity: number, unit: string) => ({ name, quantity, unit, checked: false });

describe('shortages', () => {
    it('trusts backend onShoppingList', () => {
        expect(isShortageOnList(s({ onShoppingList: true }), [])).toBe(true);
        expect(isShortageOnList(s({ onShoppingList: false }), [row('x', 99, 'g')])).toBe(false);
    });
    it('matches canonical names and treats count vs weight as covered', () => {
        const list = [row('Tomatoes', 3, 'pcs')];
        expect(isShortageOnList(s({ name: 'tomato', needed: 300, unit: 'g' }), list)).toBe(true);
        expect(isShortageOnList(s({ name: 'onion' }), list)).toBe(false);
    });
    it('partial same-unit quantity is not covered', () => {
        expect(isShortageOnList(s({ name: 'rice', needed: 500 }), [row('rice', 100, 'g')])).toBe(false);
    });
    it('ignores checked rows', () => {
        expect(isShortageOnList(s({ name: 'rice' }), [{ ...row('rice', 5, 'g'), checked: true }])).toBe(false);
    });
    it('splits missing vs on list; vague never buyable', () => {
        const list = [row('garlic', 1, 'clove')];
        const all = [s({ name: 'garlic', unit: 'clove' }), s({ name: 'beef' }), s({ name: 'pepper（少許）', needed: 0, unit: '' })];
        expect(shortagesOnList(all, list).map((x) => x.name)).toEqual(['garlic']);
        expect(shortagesNotOnList(all, list)).toHaveLength(2);
        expect(buyableShortages(all, list).map((x) => x.name)).toEqual(['beef']);
    });
    it('names are clean, vague last, no quantities', () => {
        const r = shortageNames([s({ name: 'pepper（少許） (0)', needed: 0, unit: '' }), s({ name: 'beef' })]);
        expect(r.names).toEqual(['beef', 'pepper']);
    });
});
