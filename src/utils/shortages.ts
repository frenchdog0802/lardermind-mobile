/** Shortage helpers for the calendar alert (mirrors the web src/utils/shortages.ts). */
import { resolveAmount } from './amountNote';
import { fromBase, kindOf, normalizeUnit, toBase } from './units';

export type ShortageLike = {
    ingredient_id?: string;
    name: string;
    needed: number;
    available?: number;
    unit: string;
    /** Free-text amount ("a pinch", "少許") for vague ingredients. */
    amount_note?: string | null;
    /** Backend flag: already covered by the user's unchecked shopping rows. */
    onShoppingList?: boolean;
    stillNeeded?: number;
};

type ShoppingRowLike = {
    name: string;
    quantity: number | string;
    unit?: string | null;
    checked?: boolean;
};

const round = (n: number) => Math.round(n * 1000) / 1000;

/** A shortage with no real quantity ("a pinch of pepper"): note/suffix present or needed <= 0. */
export function isVagueShortage(s: ShortageLike): boolean {
    const r = resolveAmount({ name: s.name, quantity: s.needed, unit: s.unit, amount_note: s.amount_note });
    return r.note !== '' || !((s.needed ?? 0) > 0);
}

/** Clean name for display; never carries a "(0)" or doubled vague suffix. */
export function shortageDisplayName(s: ShortageLike): string {
    return resolveAmount({ name: s.name, quantity: s.needed, unit: s.unit, amount_note: s.amount_note }).name || s.name;
}

export function shortageDeficit(s: ShortageLike): number {
    return round(Math.max(0, (s.needed ?? 0) - (s.available ?? 0)));
}

const NAME_NOISE = new Set(['fresh', 'large', 'small', 'medium', 'whole', 'organic', 'ripe', 'raw', 'extra', 'virgin', 'pure', 'plain', 'big']);
const COOK_STATE = new Set(['cooked', 'uncooked', 'dry', 'dried']);
const STAPLES = new Set(['rice', 'pasta', 'spaghetti', 'macaroni', 'penne', 'noodle', 'quinoa', 'couscous', 'oat', 'oatmeal', 'bean', 'lentil', 'chickpea', 'barley']);

function singular(t: string): string {
    if (t.length <= 3 || /[^a-z]/.test(t)) return t;
    if (t.endsWith('ies') && t.length > 4) return `${t.slice(0, -3)}y`;
    if (/(oes|ches|shes|xes|sses)$/.test(t)) return t.slice(0, -2);
    if (t.endsWith('s') && !t.endsWith('ss') && !t.endsWith('us')) return t.slice(0, -1);
    return t;
}

/** Canonical name key: case / plural / filler words / cooked-vs-dry staples. */
export function shortageNameKey(name: string): string {
    let tokens = name
        .toLowerCase()
        .replace(/[(（][^)）]*[)）]/g, ' ')
        .replace(/[,;]+/g, ' ')
        .split(/\s+/)
        .filter(Boolean)
        .filter((t) => !NAME_NOISE.has(t))
        .map(singular);
    if (tokens.some((t) => STAPLES.has(t))) tokens = tokens.filter((t) => !COOK_STATE.has(t));
    return tokens.join(' ');
}

/** Row quantity in `unit` when both share a measurement family; else null. */
function rowQtyInUnit(qty: number, rowUnit: string | null | undefined, unit: string | null | undefined): number | null {
    const from = normalizeUnit(rowUnit);
    const to = normalizeUnit(unit);
    if (from === to) return qty;
    const kind = kindOf(from);
    if (!from || !to || kind === 'count' || kind == null || kind !== kindOf(to)) return null;
    return fromBase(toBase(qty, from, kind), to, kind);
}

function qtyOnShoppingList(name: string, unit: string | null | undefined, list: ShoppingRowLike[]): number {
    const key = shortageNameKey(name);
    let have = 0;
    for (const row of list) {
        if (row.checked || shortageNameKey(row.name) !== key) continue;
        const q = rowQtyInUnit(Number(row.quantity) || 0, row.unit, unit);
        if (q != null) have += q;
    }
    return have;
}

/**
 * Already covered by an unchecked shopping row? Trusts backend `onShoppingList`; otherwise
 * matches by canonical name. Vague: any same-name row. Numeric: quantity suffices, or the row
 * is count vs weight (not comparable, counts as covered).
 */
export function isShortageOnList(s: ShortageLike, shoppingList: ShoppingRowLike[]): boolean {
    if (typeof s.onShoppingList === 'boolean') return s.onShoppingList;
    const name = shortageDisplayName(s);
    const key = shortageNameKey(name);
    const rows = shoppingList.filter((r) => !r.checked && shortageNameKey(r.name) === key);
    if (rows.length === 0) return false;
    if (isVagueShortage(s)) return true;
    if (round(Math.max(0, shortageDeficit(s) - qtyOnShoppingList(name, s.unit, shoppingList))) <= 1e-6) return true;
    return rows.some((r) => rowQtyInUnit(1, r.unit, s.unit) == null);
}

export function shortagesNotOnList<T extends ShortageLike>(shortages: T[], list: ShoppingRowLike[]): T[] {
    return shortages.filter((s) => !isShortageOnList(s, list));
}

export function shortagesOnList<T extends ShortageLike>(shortages: T[], list: ShoppingRowLike[]): T[] {
    return shortages.filter((s) => isShortageOnList(s, list));
}

/** Names only (no quantities), real quantities before vague ones; up to `max` plus overflow count. */
export function shortageNames<T extends ShortageLike>(shortages: T[], max = 3): { names: string[]; more: number } {
    const ordered = [...shortages].sort((a, b) => Number(isVagueShortage(a)) - Number(isVagueShortage(b)));
    return { names: ordered.slice(0, max).map(shortageDisplayName), more: Math.max(0, ordered.length - max) };
}

/** Only numeric shortages not already listed may drive an "add missing" action. */
export function buyableShortages<T extends ShortageLike>(shortages: T[], list: ShoppingRowLike[]): T[] {
    return shortagesNotOnList(shortages, list).filter((s) => !isVagueShortage(s));
}
