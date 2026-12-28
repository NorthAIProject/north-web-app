// Numbers as north-client prints them. Apart from view.ts so that a page with one
// plate on it (the coach's chat) does not load the meal plan helpers.

import { sprintf, type Translator } from '#lib/i18n/index.js';

/**
 * The shared tf, plus Go's half-to-even rounding for "%.0f" arguments (the
 * shared formatter rounds halves up), so both apps show the same numbers.
 */
export function tf(i18n: Translator, key: string, ...args: unknown[]): string {
	const format = i18n.t(key);
	return sprintf(i18n.locale, format, evenHalves(format, args));
}

function evenHalves(format: string, args: unknown[]): unknown[] {
	const out = [...args];
	let next = 0;
	for (const m of format.matchAll(/%(?:\[(\d+)\])?([-+ #0]*\d*(?:\.\d+)?)(?:\[(\d+)\])?([a-z%])/g)) {
		if (m[4] === '%') continue;
		const index = m[1] ?? m[3];
		const at = index ? Number(index) - 1 : next;
		next = at + 1;
		if (m[4] === 'f' && m[2].endsWith('.0') && typeof out[at] === 'number') out[at] = goRound(out[at]);
	}
	return out;
}

/** Go's fmt "%.0f" rounding: an exact half goes to the even neighbour. */
export function goRound(v: number): number {
	const floor = Math.floor(v);
	if (v - floor === 0.5) return floor % 2 === 0 ? floor : floor + 1;
	return Math.round(v);
}

/** "%.0f kcal", as the templates print a total. */
export const kcal = (v: number) => `${goRound(v).toFixed(0)} kcal`;
