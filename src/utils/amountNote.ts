/**
 * Vague amounts ("少許", "a pinch", "適量"): backend sends quantity 0, unit ''
 * and an additive `amount_note`. Older rows may carry the note as a name
 * suffix, e.g. "black pepper（少許）".
 */

const TRAILING_NOTE = /^(.*?)\s*[（(]\s*([^（()）]+?)\s*[）)]\s*$/;

export type AmountLike = {
  name?: string | null;
  quantity?: number | string | null;
  unit?: string | null;
  amount_note?: string | null;
};

/** Split a legacy "name（note）" suffix. Returns the input name when none is found. */
export function splitNameNote(rawName: string): { name: string; note?: string } {
  const text = String(rawName ?? '').trim();
  const m = TRAILING_NOTE.exec(text);
  if (m && m[1].trim() && m[2].trim()) {
    return { name: m[1].trim(), note: m[2].trim() };
  }
  return { name: text };
}

/** Clean name + note for display and save; explicit amount_note wins over a name suffix. */
export function resolveAmount(item: AmountLike): { name: string; note: string } {
  const explicit = typeof item.amount_note === 'string' ? item.amount_note.trim() : '';
  const qty = Number(item.quantity);
  const noQty = !Number.isFinite(qty) || qty <= 0;
  const split = splitNameNote(item.name ?? '');
  // Only strip a suffix when the amount is vague, so "Salt (fine)" with a real quantity is untouched.
  if (explicit) return { name: split.note ? split.name : (item.name ?? '').trim(), note: explicit };
  if (split.note && noQty) return { name: split.name, note: split.note };
  return { name: (item.name ?? '').trim(), note: '' };
}

/** True when the row should show a note instead of a numeric quantity. */
export function isVagueAmount(item: AmountLike): boolean {
  const qty = Number(item.quantity);
  return resolveAmount(item).note !== '' && (!Number.isFinite(qty) || qty <= 0);
}

type IngredientRow = {
  name: string;
  quantity: number;
  unit: string;
  amount_note?: string;
};

/**
 * Normalize a recipe ingredient row: tolerate a missing amount_note, move a
 * legacy "name（note）" suffix into amount_note, and force vague rows to
 * quantity 0 / unit ''. Non-vague rows are returned unchanged.
 */
export function normalizeIngredientRow<T extends IngredientRow>(row: T): T {
  if (!row || typeof row !== 'object') return row;
  if (!isVagueAmount(row)) return row;
  const { name, note } = resolveAmount(row);
  return { ...row, name, amount_note: note, quantity: 0, unit: '' };
}
