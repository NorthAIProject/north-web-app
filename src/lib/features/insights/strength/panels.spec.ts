import { describe, expect, it } from 'vitest';
import balanceGolden from './testdata/balance.json';
import balanceEmptyGolden from './testdata/balance_needs_data.json';
import changesGolden from './testdata/changes.json';
import changesEmptyGolden from './testdata/changes_needs_data.json';
import planGolden from './testdata/plan.json';
import planNoneGolden from './testdata/plan_no_plan.json';
import {
	balanceScale,
	bandOf,
	defaultWeekIndex,
	isRunningWeek,
	loadScale,
	muscleRows,
	pct,
	placement,
	positionKey,
	weekHasPlan,
	weekIndex,
	type BalanceStats,
	type MuscleDose
} from './balance.js';
import {
	changeIcon,
	familyKey,
	isMonth,
	monthOf,
	monthSteps,
	shiftMonth,
	type MonthlyChanges
} from './changes.js';
import { planScale, planState, planWeeks, weekPosition, type PlanStats } from './plan.js';

// The goldens are the API's own test fixtures at the contract commit, copied
// here so the panels' rules are checked against real responses.
const balance = balanceGolden as BalanceStats;
const balanceEmpty = balanceEmptyGolden as BalanceStats;
const plan = planGolden as PlanStats;
const planNone = planNoneGolden as PlanStats;
const changes = changesGolden as MonthlyChanges;
const changesEmpty = changesEmptyGolden as MonthlyChanges;

const dose = (over: Partial<MuscleDose>): MuscleDose => ({
	muscle: 'quads',
	label: 'Quads',
	sets: 4,
	plannedLow: 3.2,
	planned: 4,
	plannedHigh: 4.8,
	previousSets: 3,
	...over
});

describe('balance: which week', () => {
	it('defaults to the last finished week, the one before the running week', () => {
		expect(defaultWeekIndex(balance.weeks)).toBe(balance.weeks.length - 2);
		expect(balance.weeks[defaultWeekIndex(balance.weeks)].weekStart).toBe('2026-11-09');
		expect(defaultWeekIndex(balanceEmpty.weeks)).toBe(6);
	});

	it('falls back to the running week when it is the only one, and to none when empty', () => {
		expect(defaultWeekIndex([{}])).toBe(0);
		expect(defaultWeekIndex([])).toBe(-1);
	});

	it('takes the running week to be the last one, whatever the length', () => {
		expect(isRunningWeek(balance.weeks, balance.weeks.length - 1)).toBe(true);
		expect(isRunningWeek(balance.weeks, 0)).toBe(false);
		expect(isRunningWeek([], 0)).toBe(false);
	});

	it('keeps a chosen week in range and otherwise uses the default', () => {
		expect(weekIndex(balance.weeks, 1)).toBe(1);
		expect(weekIndex(balance.weeks, 99)).toBe(balance.weeks.length - 2);
		expect(weekIndex(balance.weeks, null)).toBe(balance.weeks.length - 2);
		expect(weekIndex(balance.weeks, -1)).toBe(balance.weeks.length - 2);
	});
});

describe('balance: the plan band', () => {
	it('draws the band from the plan', () => {
		expect(bandOf(dose({}))).toEqual({ low: 3.2, planned: 4, high: 4.8 });
	});

	it('draws no band in a week with no plan (planned null)', () => {
		const m = dose({ planned: null, plannedLow: null, plannedHigh: null });
		expect(bandOf(m)).toBeNull();
		expect(placement(m)).toBe('none');
		expect(weekHasPlan({ weekStart: '2026-11-02', muscles: [m] })).toBe(false);
	});

	it('draws no band for a muscle the plan asked nothing of (planned 0)', () => {
		const m = dose({ planned: 0, plannedLow: 0, plannedHigh: 0, sets: 2 });
		expect(bandOf(m)).toBeNull();
		expect(placement(m)).toBe('none');
		expect(weekHasPlan({ weekStart: '2026-11-02', muscles: [m] })).toBe(true);
	});

	it('places sets below, inside or above the band', () => {
		expect(placement(dose({ sets: 2 }))).toBe('below');
		expect(placement(dose({ sets: 3.2 }))).toBe('in');
		expect(placement(dose({ sets: 4.8 }))).toBe('in');
		expect(placement(dose({ sets: 6 }))).toBe('above');
	});

	it('reads the golden: Delts below its range in the last finished week', () => {
		const rows = muscleRows(balance.weeks[defaultWeekIndex(balance.weeks)]);
		expect(rows.find((r) => r.muscle === 'delts')?.place).toBe('below');
	});

	it('leaves out a muscle with nothing on any count', () => {
		const rows = muscleRows({
			weekStart: '2026-11-02',
			muscles: [
				dose({
					muscle: 'abs',
					sets: 0,
					previousSets: 0,
					planned: null,
					plannedLow: null,
					plannedHigh: null
				}),
				dose({
					muscle: 'calves',
					sets: 0,
					previousSets: 0,
					planned: 0,
					plannedLow: 0,
					plannedHigh: 0
				}),
				dose({ muscle: 'quads', sets: 0, previousSets: 0 })
			]
		});
		expect(rows.map((r) => r.muscle)).toEqual(['quads']);
		expect(muscleRows(undefined)).toEqual([]);
	});

	it('keeps one scale across every week, so switching weeks does not rescale', () => {
		const scale = balanceScale(balance.weeks);
		const top = Math.max(
			...balance.weeks.flatMap((w) =>
				w.muscles.map((m) => Math.max(m.sets, m.previousSets, m.plannedHigh ?? 0))
			)
		);
		expect(scale).toBe(Math.ceil(top));
		expect(balanceScale(balanceEmpty.weeks)).toBe(1);
		expect(pct(5, 10)).toBe(50);
		expect(pct(12, 10)).toBe(100);
		expect(pct(1, 0)).toBe(0);
	});
});

describe('balance: weekly load', () => {
	it('scales to the largest week or baseline', () => {
		expect(loadScale(balance.load.weekly)).toBe(17);
		expect(loadScale([])).toBe(1);
	});

	it('names a known position and nothing for an unknown or empty one', () => {
		expect(positionKey('above')).toBe('insights.balance.load.position.above');
		expect(positionKey('')).toBeNull();
		expect(positionKey('sideways')).toBeNull();
	});
});

describe('plan against outcome', () => {
	it('reads three states: no plan, a plan with no finished week, ready', () => {
		expect(planState(planNone)).toBe('none');
		expect(planState({ hasPlan: true, weeksCounted: 0 })).toBe('waiting');
		expect(planState(plan)).toBe('ready');
	});

	it('marks only the last week as running, and never judges it', () => {
		const weeks = planWeeks(plan.weeks);
		expect(weeks.filter((w) => w.running)).toHaveLength(1);
		expect(weeks.at(-1)).toMatchObject({
			running: true,
			status: 'running',
			weekStart: '2026-11-16'
		});
	});

	it('draws a week with nothing planned as a rest week, not a miss', () => {
		const weeks = planWeeks(plan.weeks);
		expect(weeks[0]).toMatchObject({ planned: 0, status: 'rest' });
		expect(weeks.filter((w) => w.status === 'short').map((w) => w.weekStart)).toEqual([
			'2026-10-26'
		]);
		expect(weeks.filter((w) => w.status === 'on')).toHaveLength(5);
		expect(planWeeks([])).toEqual([]);
	});

	it('scales the columns to the most sessions in a week', () => {
		expect(planScale(plan.weeks)).toBe(2);
		expect(planScale([])).toBe(1);
	});

	it('places a plan change inside its week', () => {
		expect(weekPosition(plan.weeks, '2026-10-07')).toBeCloseTo(1 + 2 / 7);
		expect(weekPosition(plan.weeks, '2026-09-28')).toBe(0);
		expect(weekPosition(plan.weeks, '2026-12-25')).toBeNull();
		expect(weekPosition(plan.weeks, 'nonsense')).toBeNull();
	});
});

describe('what changed', () => {
	it('steps months across a year and never past the current month', () => {
		expect(shiftMonth('2026-01', -1)).toBe('2025-12');
		expect(shiftMonth('2026-12', 1)).toBe('2027-01');
		const today = new Date(2026, 11, 3);
		expect(monthOf(today)).toBe('2026-12');
		expect(monthSteps('2026-11', today)).toEqual({ prev: '2026-10', next: '2026-12' });
		expect(monthSteps('2026-12', today)).toEqual({ prev: '2026-11', next: null });
		expect(monthSteps('2099-01', today)).toEqual({ prev: '2026-12', next: null });
	});

	it('accepts only real YYYY-MM months', () => {
		expect(isMonth('2026-11')).toBe(true);
		expect(isMonth('2026-13')).toBe(false);
		expect(isMonth('2026-1')).toBe(false);
		expect(isMonth(null)).toBe(false);
	});

	it('gives each direction the same neutral treatment and an unknown one a plain mark', () => {
		expect(changes.items.map((c) => changeIcon(c.direction))).toEqual([
			'up',
			'down',
			'up',
			'down',
			'down'
		]);
		expect(changeIcon('sideways')).toBe('other');
		expect(familyKey('dose')).toBe('insights.changes.family.dose');
		expect(familyKey('mood')).toBe('insights.changes.family.other');
	});

	it('has no items when it needs data', () => {
		expect(changesEmpty.items).toEqual([]);
		expect(changesEmpty.read).not.toBe('');
	});
});

describe('page links', () => {
	it('keeps the other parameters and drops the one-off lift', async () => {
		const { statsHref } = await import('./links.js');
		const url = new URL('http://x/app/insights/strength?range=year&month=2026-10&lift=bench');
		expect(statsHref(url, { month: '2026-09' })).toBe(
			'/app/insights/strength?range=year&month=2026-09'
		);
		expect(statsHref(url, { range: 'month' })).toBe(
			'/app/insights/strength?range=month&month=2026-10'
		);
		expect(statsHref(new URL('http://x/a?lift=b'), { month: null })).toBe('/app/insights/strength');
	});
});
