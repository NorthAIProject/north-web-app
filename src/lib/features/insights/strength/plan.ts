// Plan against outcome (GET /training-stats/plan): the pure rules of the
// panel. Weeks arrive oldest first and the last one is always the running
// week; the client's clock is never asked which week is running.

import type { components } from '#lib/api/generated/schema.js';

export type PlanStats = components['schemas']['TrainingStatsPlan'];
export type PlanWeek = components['schemas']['TrainingStatsPlanWeek'];

/**
 * none: no plan at all. waiting: a plan, but no finished week has asked for a
 * session yet, so there is nothing to count. ready: at least one week counted.
 */
export type PlanState = 'none' | 'waiting' | 'ready';

export function planState(plan: Pick<PlanStats, 'hasPlan' | 'weeksCounted'>): PlanState {
	if (!plan.hasPlan) return 'none';
	return plan.weeksCounted > 0 ? 'ready' : 'waiting';
}

/**
 * How a week reads. running: the week in progress, never judged. rest: the
 * plan asked for nothing (or there was no plan yet), drawn empty and never as
 * a miss. on: every planned session done. short: some planned session not
 * done, said in words and drawn hollow, never in red.
 */
export type WeekStatus = 'running' | 'rest' | 'on' | 'short';

export type PlanWeekView = PlanWeek & { status: WeekStatus; running: boolean };

export function planWeeks(weeks: readonly PlanWeek[]): PlanWeekView[] {
	return weeks.map((w, i) => {
		const running = i === weeks.length - 1;
		const status: WeekStatus = running
			? 'running'
			: w.planned <= 0
				? 'rest'
				: w.done >= w.planned
					? 'on'
					: 'short';
		return { ...w, status, running };
	});
}

/** The tallest column the chart needs: the most sessions planned or done in a week, at least 1. */
export function planScale(weeks: readonly PlanWeek[]): number {
	return Math.max(1, ...weeks.map((w) => Math.max(w.planned, w.done)));
}

/**
 * Where a dated plan change falls on the weekly columns: the column's index
 * plus how far into its week the day is (0 = Monday). Null outside the weeks.
 */
export function weekPosition(
	weeks: readonly Pick<PlanWeek, 'weekStart'>[],
	date: string
): number | null {
	const day = Date.parse(`${date}T00:00:00Z`);
	if (Number.isNaN(day)) return null;
	for (const [i, w] of weeks.entries()) {
		const start = Date.parse(`${w.weekStart}T00:00:00Z`);
		const offset = (day - start) / 86_400_000;
		if (offset >= 0 && offset < 7) return i + offset / 7;
	}
	return null;
}
