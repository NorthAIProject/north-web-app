// Training stats (GET /training-stats/*): the pure parts of the page, so the
// rules live somewhere a test can reach. Numbers arrive in kilograms and
// centimetres; #lib/units turns them into the person's units.

import type { components } from '#lib/api/generated/schema.js';
import { formatTime } from '#lib/components/khepri/dates.js';
import type { Translator } from '#lib/i18n/index.js';
import type { ChartSpecRule } from '#lib/components/ui/chart/index.js';
import { lineWithMarkers, type ChartSpec } from '#lib/features/viz/chartjs.js';
import { massFromKg, massUnit } from '#lib/units.js';
import type { RangeView } from '../types.js';
import { liftAnchor } from './links.js';

export { drawable, horizonLiftHref, isReady, liftAnchor, strengthLiftHref } from './links.js';

type Schemas = components['schemas'];
export type StrengthStats = Schemas['TrainingStatsStrength'];
export type StatsLift = Schemas['TrainingStatsLift'];
export type RepRecords = Schemas['TrainingStatsRepRecords'];
export type Revision = Schemas['TrainingStatsRevision'];

/** The strength family's colour, the same token the activity terrain uses for strength. */
export const STRENGTH_COLOUR = 'var(--north-sport-strength)';
/** Record days: an improvement, so the success token; size and a ring carry it too. */
export const RECORD_COLOUR = 'var(--north-success)';

/** The windows /training-stats/* reads, in selector order. Anything else is quarter. */
export const STATS_RANGES = ['week', 'month', 'quarter', 'year'] as const;
export const DEFAULT_STATS_RANGE = 'quarter';

/**
 * The range selector for a training-stats page. The endpoints send only the
 * key they answered for, not the insights RangeView, so the labels come from
 * the catalogue's range.* entries (the API's timerange labels).
 */
export function statsRangeView(i18n: Pick<Translator, 't'>, key: string | undefined): RangeView {
	const selected = (STATS_RANGES as readonly string[]).includes(key ?? '')
		? key!
		: DEFAULT_STATS_RANGE;
	return {
		key: selected,
		label: i18n.t(`range.${selected}`),
		options: STATS_RANGES.map((k) => ({ key: k, label: i18n.t(`range.${k}`) }))
	};
}

/** A calendar date ("2026-11-20") as "20 Nov" / "Nov 20". Date-only, so read in UTC. */
export function dayLabel(i18n: Pick<Translator, 'locale'>, date: string): string {
	return formatTime(i18n.locale, `${date}T00:00:00Z`, 'Jan 2', 'UTC');
}

/** A calendar date with its year, for tables that span more than one. */
export function fullDayLabel(i18n: Pick<Translator, 'locale'>, date: string): string {
	return formatTime(i18n.locale, `${date}T00:00:00Z`, '2 Jan 2006', 'UTC');
}

/** Sessions since the last record, as words. */
export function sinceRecordText(i18n: Pick<Translator, 't' | 'tf'>, sessions: number): string {
	if (sessions <= 0) return i18n.t('insights.strength.since.zero');
	if (sessions === 1) return i18n.t('insights.strength.since.one');
	return i18n.tf('insights.strength.since.many', sessions);
}

/** How a status chip is drawn. The words always come from statusText. */
export type StatusTone = 'up' | 'flat' | 'down' | 'none';

/** status is an open string; anything unknown is drawn neutral. */
export function statusTone(status: string): StatusTone {
	switch (status) {
		case 'progressing':
			return 'up';
		case 'holding':
		case 'plateau':
			return 'flat';
		case 'sliding':
			return 'down';
		default:
			return 'none';
	}
}

/** The newest point: the lift's current estimated max. */
export const latestPoint = (lift: StatsLift) => lift.points.at(-1);

/** The e1RM line with its record days marked, in the person's units. */
export function liftChart(
	i18n: Pick<Translator, 't' | 'tf' | 'has' | 'locale'>,
	lift: StatsLift,
	units: string,
	revisions: readonly Revision[] = []
): ChartSpec {
	const unit = massUnit(units);
	const values = lift.points.map((p) => round1(massFromKg(p.e1rmKg, units)));
	const rules = revisionRules(i18n, lift.points, revisions);
	const title = i18n.tf('insights.strength.chart.title', lift.name);
	// The ticks are not in the hidden table, so the summary says what they mark.
	const drawn = revisions.filter((_, i) => rules.some((r) => r.index === i));
	return lineWithMarkers(`stats-lift-${liftAnchor(lift.key)}`, {
		labels: lift.points.map((p) => dayLabel(i18n, p.date)),
		line: { label: i18n.tf('insights.strength.chart.line', unit), values, colour: STRENGTH_COLOUR },
		markers: {
			label: i18n.tf('insights.strength.chart.records', unit),
			values: lift.points.map((p, i) => (p.pr ? values[i] : null)),
			colour: RECORD_COLOUR
		},
		lineDots: lift.points.length <= 24,
		rules: rules.map(({ at, label }) => ({ at, label })),
		title: drawn.length > 0 ? `${title}. ${revisionSentence(i18n, drawn)}` : title
	});
}

/** The short word drawn on a plan-change tick. kind is an open string. */
export function revisionLabel(i18n: Pick<Translator, 't' | 'has'>, kind: string): string {
	const key = `insights.strength.revision.${kind}`;
	return i18n.has(key) ? i18n.t(key) : i18n.t('insights.strength.revision.other');
}

/** "Plan changes: Plan edited: Upper Lower (Oct 28)." */
export function revisionSentence(
	i18n: Pick<Translator, 'tf' | 'locale'>,
	revisions: readonly Revision[]
): string {
	return i18n.tf(
		'insights.strength.chart.revisions',
		revisions.map((r) => `${r.text} (${dayLabel(i18n, r.date)})`).join('; ')
	);
}

const dayNumber = (date: string) => Date.parse(`${date}T00:00:00Z`) / 86_400_000;

/**
 * Where each plan change falls on a lift's line. The x axis has one place per
 * training day, so a change between two of them sits in proportion to the
 * days; one outside the first and last training day is not drawn (the list
 * above the charts still names it). index is the revision's position.
 */
export function revisionRules(
	i18n: Pick<Translator, 't' | 'has'>,
	points: readonly { date: string }[],
	revisions: readonly Revision[]
): (ChartSpecRule & { index: number })[] {
	if (points.length < 2) return [];
	const days = points.map((p) => dayNumber(p.date));
	const out: (ChartSpecRule & { index: number })[] = [];
	revisions.forEach((r, index) => {
		const d = dayNumber(r.date);
		if (d < days[0] || d > days[days.length - 1]) return;
		const i = days.findIndex((x, k) => k === days.length - 1 || (x <= d && d < days[k + 1]));
		const at = i === days.length - 1 ? i : i + (d - days[i]) / (days[i + 1] - days[i]);
		out.push({ at, label: revisionLabel(i18n, r.kind), index });
	});
	return out;
}

/** One decimal, half away from zero: what a chart axis and table can carry. */
export function round1(v: number): number {
	return Math.round(v * 10 + Number.EPSILON * Math.sign(v)) / 10;
}
