// What changed (GET /training-stats/changes): the month control and the
// list's rules. The sentences arrive written in the person's language and
// units; only `text` is shown, since `magnitude` is in kilograms whatever the
// person's units.

import type { components } from '#lib/api/generated/schema.js';

export type MonthlyChanges = components['schemas']['TrainingStatsChanges'];
export type MonthlyChange = components['schemas']['TrainingStatsChange'];

const MONTH = /^(\d{4})-(\d{2})$/;

/** Whether s reads as YYYY-MM with a real month. */
export function isMonth(s: string | null | undefined): s is string {
	const m = MONTH.exec(s ?? '');
	return !!m && Number(m[2]) >= 1 && Number(m[2]) <= 12;
}

/** The month n months after (or before, n < 0) a YYYY-MM month. */
export function shiftMonth(month: string, n: number): string {
	const [y, m] = month.split('-').map(Number);
	const total = y * 12 + (m - 1) + n;
	const year = Math.floor(total / 12);
	return `${String(year).padStart(4, '0')}-${String((total % 12) + 1).padStart(2, '0')}`;
}

/** The calendar month containing today, in the reader's own clock. */
export function monthOf(today: Date): string {
	return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
}

/**
 * The months either side of the one shown. There is no next month once the
 * one shown is the current month: the API refuses a month that has not begun.
 */
export function monthSteps(month: string, today: Date): { prev: string; next: string | null } {
	const current = monthOf(today);
	// A future month (typed into the URL) steps back to the current one.
	if (month > current) return { prev: current, next: null };
	const next = shiftMonth(month, 1);
	return { prev: shiftMonth(month, -1), next: next <= current ? next : null };
}

/**
 * The icon a change gets. Neither direction is good or bad (a fall in weight
 * or in sets is not a verdict), so both are drawn in the same colour; an
 * unknown direction gets a neutral mark.
 */
export function changeIcon(direction: string): 'up' | 'down' | 'other' {
	return direction === 'up' || direction === 'down' ? direction : 'other';
}

/** The catalogue key naming a change's family, or the generic one for an unknown family. */
export function familyKey(family: string): string {
	return ['strength', 'dose', 'adherence', 'body'].includes(family)
		? `insights.changes.family.${family}`
		: 'insights.changes.family.other';
}
