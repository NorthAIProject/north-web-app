import { describe, expect, it } from 'vitest';
import { createTranslator } from '#lib/i18n/index.js';
import {
	drawable,
	horizonLiftHref,
	isReady,
	liftAnchor,
	liftChart,
	showsLine,
	sinceRecordText,
	statsRangeView,
	statusTone,
	strengthLiftHref,
	dayLabel,
	revisionLabel,
	revisionRules,
	type StatsLift
} from './view';

const messages = {
	'range.week': 'Last 7 days',
	'range.month': 'Last 30 days',
	'range.quarter': 'Last 90 days',
	'range.year': 'Last 12 months',
	'insights.strength.since.zero': 'Record set last session',
	'insights.strength.since.one': '1 session since the last record',
	'insights.strength.since.many': '%[1]d sessions since the last record',
	'insights.strength.chart.line': 'Est. 1RM (%[1]s)',
	'insights.strength.chart.records': 'Record (%[1]s)',
	'insights.strength.chart.title': '%[1]s, estimated one-rep max by training day',
	'insights.strength.chart.revisions': 'Plan changes: %[1]s.',
	'insights.strength.revision.edited': 'Plan edited',
	'insights.strength.revision.other': 'Plan changed'
};
const en = createTranslator('en', messages, {});
const pt = createTranslator('pt-PT', messages, {});

// From north-client internal/trainingstats/testdata/trainingstats_strength.golden.json.
const squat: StatsLift = {
	key: 'barbell-squat',
	name: 'Barbell Squat',
	slug: 'barbell-squat',
	status: 'progressing',
	statusText: 'Progressing',
	exposuresSincePr: 0,
	slopePctPerWeek: 0.75,
	state: 'ready',
	needs: [],
	points: [
		{ date: '2026-11-13', e1rmKg: 139, pr: true },
		{ date: '2026-11-17', e1rmKg: 138, pr: false },
		{ date: '2026-11-20', e1rmKg: 140, pr: true }
	],
	read: 'Estimated max is rising about 0.8% a week, and the last session set a new best of 140.0 kg.'
};

describe('training stats range', () => {
	it('offers the four windows the endpoints read, labelled from the catalogue', () => {
		const view = statsRangeView(en, 'month');
		expect(view.key).toBe('month');
		expect(view.label).toBe('Last 30 days');
		expect(view.options.map((o) => o.key)).toEqual(['week', 'month', 'quarter', 'year']);
	});

	it('falls back to quarter, as the API does, for anything else', () => {
		expect(statsRangeView(en, 'today').key).toBe('quarter');
		expect(statsRangeView(en, undefined).key).toBe('quarter');
	});
});

describe('lift state', () => {
	it('draws only a ready lift with at least two points', () => {
		expect(isReady('ready')).toBe(true);
		expect(isReady('needs_data')).toBe(false);
		expect(isReady('something_new')).toBe(false);
		expect(drawable([])).toBe(false);
		expect(drawable([1])).toBe(false);
		expect(drawable([1, 2])).toBe(true);
	});

	it('keeps the line of a lift with history but too few recent sessions', () => {
		expect(showsLine('needs_data', Array(6).fill(0))).toBe(true);
		expect(showsLine('needs_data', Array(5).fill(0))).toBe(false);
		expect(showsLine('ready', Array(2).fill(0))).toBe(true);
		expect(showsLine('ready', Array(1).fill(0))).toBe(false);
	});

	it('maps known statuses to a direction and anything else to neutral', () => {
		expect(statusTone('progressing')).toBe('up');
		expect(statusTone('holding')).toBe('flat');
		expect(statusTone('plateau')).toBe('flat');
		expect(statusTone('sliding')).toBe('down');
		expect(statusTone('insufficient')).toBe('none');
		expect(statusTone('deloading')).toBe('none');
	});

	it('counts sessions since the last record in words', () => {
		expect(sinceRecordText(en, 0)).toBe('Record set last session');
		expect(sinceRecordText(en, 1)).toBe('1 session since the last record');
		expect(sinceRecordText(en, 20)).toBe('20 sessions since the last record');
	});
});

describe('lift links', () => {
	it('makes an element id from a key with spaces', () => {
		expect(liftAnchor('cable curl')).toBe('lift-cable-curl');
		expect(liftAnchor('barbell-squat')).toBe('lift-barbell-squat');
		expect(liftAnchor('Développé couché')).toBe('lift-développé-couché');
		expect(liftAnchor('  ')).toBe('lift-unnamed');
	});

	it('encodes the key in both directions between Horizon and the stats page', () => {
		expect(horizonLiftHref('cable curl')).toBe('/app/horizon/lifts/cable%20curl');
		expect(strengthLiftHref('cable curl')).toBe(
			'/app/insights/strength?lift=cable%20curl#lift-cable-curl'
		);
	});
});

describe('lift chart', () => {
	it('labels days in UTC so a date-only value never shifts', () => {
		expect(dayLabel(en, '2026-11-20')).toBe('Nov 20');
		expect(dayLabel(pt, '2026-11-20')).toBe('20 nov');
	});

	it('marks only the record days, in kilograms', () => {
		const spec = liftChart(en, squat, 'metric');
		expect(spec.data.labels).toEqual(['Nov 13', 'Nov 17', 'Nov 20']);
		expect(spec.data.datasets[0].label).toBe('Est. 1RM (kg)');
		expect(spec.data.datasets[0].data).toEqual([139, 138, 140]);
		expect(spec.data.datasets[1].label).toBe('Record (kg)');
		expect(spec.data.datasets[1].data).toEqual([139, null, 140]);
		expect(spec.label).toBe('Barbell Squat, estimated one-rep max by training day');
	});

	it('converts to pounds for an imperial reader, rounded after converting', () => {
		const spec = liftChart(en, squat, 'imperial');
		expect(spec.data.datasets[0].label).toBe('Est. 1RM (lb)');
		expect(spec.data.datasets[0].data).toEqual([306.4, 304.2, 308.6]);
		expect(spec.data.datasets[1].data).toEqual([306.4, null, 308.6]);
	});
});

describe('plan changes on the line', () => {
	// The golden's revision: {date: 2026-10-28, kind: edited, text: "Plan edited: Upper Lower"}.
	const edited = { date: '2026-11-15', kind: 'edited', text: 'Plan edited: Upper Lower' };

	it('places a change between two training days in proportion to the days', () => {
		// Nov 13 → Nov 17 is four days; the 15th is halfway.
		expect(revisionRules(en, squat.points, [edited])).toEqual([
			{ at: 0.5, label: 'Plan edited', index: 0 }
		]);
		expect(revisionRules(en, squat.points, [{ ...edited, date: '2026-11-17' }])[0].at).toBe(1);
		expect(revisionRules(en, squat.points, [{ ...edited, date: '2026-11-20' }])[0].at).toBe(2);
	});

	it('leaves out a change outside the line, and every change on a line of one point', () => {
		expect(revisionRules(en, squat.points, [{ ...edited, date: '2026-11-01' }])).toEqual([]);
		expect(revisionRules(en, squat.points, [{ ...edited, date: '2026-11-21' }])).toEqual([]);
		expect(revisionRules(en, squat.points.slice(0, 1), [edited])).toEqual([]);
	});

	it('names an unknown kind neutrally', () => {
		expect(revisionLabel(en, 'edited')).toBe('Plan edited');
		expect(revisionLabel(en, 'merged')).toBe('Plan changed');
	});

	it('draws the ticks and says in the summary what they mark', () => {
		const spec = liftChart(en, squat, 'metric', [edited, { ...edited, date: '2026-10-01' }]);
		expect(spec.rules).toEqual([{ at: 0.5, label: 'Plan edited' }]);
		expect(spec.label).toBe(
			'Barbell Squat, estimated one-rep max by training day. Plan changes: Plan edited: Upper Lower (Nov 15).'
		);
		expect(liftChart(en, squat, 'metric').rules).toEqual([]);
	});
});
