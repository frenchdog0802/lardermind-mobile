import type { TFunction } from 'i18next';

/** Local-date YYYY-MM-DD (not UTC, so "today" matches the user's calendar). */
export function localDateString(d: Date = new Date()): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

/** Prompt asking the assistant for 7 dinners (one per day, starting today), saved, scheduled and shopped for. */
export function buildPlanPrompt(t: TFunction, now: Date = new Date()): string {
  return t('ai.planPrompt', { date: localDateString(now) });
}
