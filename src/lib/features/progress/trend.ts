// A trend as plain geometry: one range per check joined into a band, on a real
// time axis. Positions are percentages of the plot, so the drawing stretches to
// any width while its labels stay ordinary text.

import { daysBetween, niceStep } from '#lib/features/horizon/fan.js';

export type TrendPoint = {
	id: string;
	date: string;
	low: number;
	high: number;
	/**
	 * How the number was worked out: tape, photos or both, and by which model.
	 * The band breaks where it changes, so that a new method is never read as a
	 * change in the body.
	 */
	basis?: string;
};

export type TrendMark = { id: string; date: string; value: number };

export type PlacedPoint = TrendPoint & { x: number; yLow: number; yHigh: number };
export type PlacedMark = TrendMark & { x: number; y: number };

export type Trend = {
	points: PlacedPoint[];
	marks: PlacedMark[];
	/** Closed shapes, one for each stretch worked out the same way. */
	bands: string[];
	/** The lines through the middle of each stretch. */
	lines: string[];
	/** Where the method changed, as percentages from the left. */
	breaks: number[];
	yTicks: { y: number; value: number }[];
	xTicks: { x: number; date: string }[];
};

const round = (v: number) => Math.round(v * 100) / 100;

/** The chart, or null when there is nothing to draw. */
export function trend(points: TrendPoint[], marks: TrendMark[] = []): Trend | null {
	if (points.length === 0 && marks.length === 0) return null;
	const sorted = [...points].sort((a, b) => a.date.localeCompare(b.date));
	const dates = [...sorted, ...marks].map((p) => p.date).sort((a, b) => a.localeCompare(b));
	const first = dates[0];
	const last = dates.at(-1)!;
	const days = daysBetween(first, last);

	const values = [...sorted.flatMap((p) => [p.low, p.high]), ...marks.map((m) => m.value)];
	const lowest = Math.min(...values);
	const highest = Math.max(...values);
	const step = niceStep(highest - lowest || Math.abs(highest) * 0.1 || 1, 4);
	const bottom = Math.floor(lowest / step) * step;
	const top = Math.max(Math.ceil(highest / step) * step, bottom + step);

	// A single day sits in the middle rather than on an edge.
	const px = (date: string) => (days === 0 ? 50 : round((daysBetween(first, date) / days) * 100));
	const py = (v: number) => round(((top - v) / (top - bottom)) * 100);

	const placed = sorted.map((p) => ({ ...p, x: px(p.date), yLow: py(p.low), yHigh: py(p.high) }));
	const { stretches, breaks } = split(placed);

	const yTicks: Trend['yTicks'] = [];
	for (let i = Math.round((top - bottom) / step); i >= 0; i--) {
		const value = bottom + i * step;
		yTicks.push({ y: py(value), value });
	}

	return {
		points: placed,
		marks: marks.map((m) => ({ ...m, x: px(m.date), y: py(m.value) })),
		bands: stretches.filter((s) => s.length > 1).map(band),
		lines: stretches.filter((s) => s.length > 1).map((s) => path(s.map((p) => [p.x, round((p.yLow + p.yHigh) / 2)]))),
		breaks,
		yTicks,
		xTicks: days === 0 ? [{ x: 50, date: first }] : [
			{ x: 0, date: first },
			{ x: 100, date: last }
		]
	};
}

/** Cuts the points where the number began to be worked out another way. */
function split(points: PlacedPoint[]): { stretches: PlacedPoint[][]; breaks: number[] } {
	const stretches: PlacedPoint[][] = [];
	const breaks: number[] = [];
	let current: PlacedPoint[] = [];
	for (const p of points) {
		const before = current.at(-1);
		if (before && before.basis !== p.basis) {
			breaks.push(round((before.x + p.x) / 2));
			stretches.push(current);
			current = [];
		}
		current.push(p);
	}
	if (current.length) stretches.push(current);
	return { stretches, breaks };
}

const path = (points: (readonly [number, number])[]) => points.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ');

function band(points: PlacedPoint[]): string {
	const upper = points.map((p) => [p.x, p.yHigh] as const);
	const lower = points.map((p) => [p.x, p.yLow] as const).reverse();
	return `${path([...upper, ...lower])} Z`;
}

/** The point nearest to a place along the plot, in percent from the left. */
export function nearest<T extends { x: number }>(points: T[], x: number): T | undefined {
	let best: T | undefined;
	for (const p of points) if (!best || Math.abs(p.x - x) < Math.abs(best.x - x)) best = p;
	return best;
}
