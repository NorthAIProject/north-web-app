// Training balance (GET /training-stats/balance): the pure rules of the
// panel. Weeks arrive oldest first and the last one is always the running
// week. Only the muscle bars follow the week chosen; the pairs, the sets
// outside the catalogue and the reads cover the weeks returned or the last
// finished week, as the API says.

import type { components } from '#lib/api/generated/schema.js';

type Schemas = components['schemas'];
export type BalanceStats = Schemas['TrainingStatsBalance'];
export type BalanceWeek = Schemas['TrainingStatsBalanceWeek'];
export type MuscleDose = Schemas['TrainingStatsMuscleDose'];
export type BalancePair = Schemas['TrainingStatsPair'];
export type LoadWeek = Schemas['TrainingStatsLoadWeek'];

/**
 * The week shown first: the last finished one, which is the one before the
 * running week. With a single week there is only the running one.
 */
export function defaultWeekIndex(weeks: readonly unknown[]): number {
	if (weeks.length === 0) return -1;
	return weeks.length >= 2 ? weeks.length - 2 : 0;
}

export function isRunningWeek(weeks: readonly unknown[], index: number): boolean {
	return weeks.length > 0 && index === weeks.length - 1;
}

/** A clamped, valid week index: a chosen one when it is in range, else the default. */
export function weekIndex(weeks: readonly unknown[], chosen: number | null): number {
	if (chosen !== null && chosen >= 0 && chosen < weeks.length) return chosen;
	return defaultWeekIndex(weeks);
}

export type Band = { low: number; planned: number; high: number };

/**
 * The plan's range for a muscle that week. None without a plan that week
 * (planned null) and none when the plan asked nothing of the muscle
 * (planned 0): there is no range to draw in either case.
 */
export function bandOf(m: MuscleDose): Band | null {
	if (m.planned === null || m.planned <= 0) return null;
	if (m.plannedLow === null || m.plannedHigh === null) return null;
	return { low: m.plannedLow, planned: m.planned, high: m.plannedHigh };
}

/** Whether the plan said anything about this week at all. */
export function weekHasPlan(week: BalanceWeek): boolean {
	return week.muscles.some((m) => m.planned !== null);
}

export type Placement = 'below' | 'in' | 'above' | 'none';

export function placement(m: MuscleDose): Placement {
	const band = bandOf(m);
	if (!band) return 'none';
	if (m.sets < band.low) return 'below';
	if (m.sets > band.high) return 'above';
	return 'in';
}

export type MuscleRow = {
	muscle: string;
	label: string;
	sets: number;
	previous: number;
	band: Band | null;
	place: Placement;
};

/**
 * The rows for a week: every muscle that was trained, planned or trained the
 * week before. A muscle with nothing on any count is left out rather than
 * drawn as an empty row.
 */
export function muscleRows(week: BalanceWeek | undefined): MuscleRow[] {
	if (!week) return [];
	return week.muscles
		.map((m) => ({
			muscle: m.muscle,
			label: m.label,
			sets: m.sets,
			previous: m.previousSets,
			band: bandOf(m),
			place: placement(m)
		}))
		.filter((r) => r.sets > 0 || r.previous > 0 || r.band !== null);
}

/**
 * One scale for every week, so that choosing another week moves the bars
 * rather than the axis: the largest of sets, the week before and the band's
 * top over all weeks, rounded up to a whole set.
 */
export function balanceScale(weeks: readonly BalanceWeek[]): number {
	let max = 1;
	for (const w of weeks)
		for (const m of w.muscles) max = Math.max(max, m.sets, m.previousSets, m.plannedHigh ?? 0);
	return Math.ceil(max);
}

/** A value as a percentage of a scale, clamped to 0–100. */
export function pct(value: number, scale: number): number {
	if (scale <= 0) return 0;
	return Math.min(100, Math.max(0, (value / scale) * 100));
}

/** The weekly load chart's scale: the largest week or baseline, at least 1. */
export function loadScale(weekly: readonly LoadWeek[]): number {
	return Math.max(1, ...weekly.map((w) => Math.max(w.sets, w.baseline)));
}

/** The catalogue key for the load's position, or null when it has none (needs data, or unknown). */
export function positionKey(position: string): string | null {
	return ['below', 'steady', 'above'].includes(position)
		? `insights.balance.load.position.${position}`
		: null;
}
