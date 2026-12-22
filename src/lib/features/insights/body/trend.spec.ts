import { describe, expect, it } from 'vitest';
import { createTranslator } from '#lib/i18n/index.js';
import { girthSummary, rateText, type Girth, type WeightStats } from './trend';
import { girthChart, weightChart } from './trend-charts';

const messages = {
	'insights.body.trend.rate': '%[1]s a week',
	'insights.body.trend.chart.raw': 'Weigh-in (%[1]s)',
	'insights.body.trend.chart.trend': 'Trend (%[1]s)',
	'insights.body.trend.chart.title': 'Body weight: daily weigh-ins and trend',
	'insights.body.measurements.change': '%[1]s since %[2]s',
	'insights.body.measurements.chart': '%[1]s (%[2]s)'
};
const en = createTranslator('en', messages, {});
const es = createTranslator('es', messages, {});

// Shapes from trainingstats_body{,_needs_data}.golden.json.
const ready: WeightStats = {
	state: 'ready',
	needs: [],
	raw: [
		{ date: '2026-11-16', kg: 80.35 },
		{ date: '2026-11-18', kg: 80.4 },
		{ date: '2026-11-20', kg: 79.7 }
	],
	trend: [
		{ date: '2026-11-16', kg: 81 },
		{ date: '2026-11-18', kg: 80.94 },
		{ date: '2026-11-20', kg: 80.82 }
	],
	ratePerWeekKg: -0.31,
	read: 'Trend weight is 80.8 kg, falling about 0.31 kg a week.'
};
const needs: WeightStats = {
	state: 'needs_data',
	needs: [
		{
			code: 'weigh_ins',
			have: 2,
			want: 5,
			text: '2 of 5 days with a weigh-in in the last two weeks'
		}
	],
	raw: [{ date: '2026-11-16', kg: 70.15 }],
	trend: [{ date: '2026-11-16', kg: 70.15 }],
	ratePerWeekKg: null,
	read: '2 of 5 days with a weigh-in in the last two weeks. Too few to read a rate.'
};
const waist: Girth = {
	key: 'waist',
	label: 'Waist',
	points: [
		{ date: '2026-10-25', cm: 86 },
		{ date: '2026-11-15', cm: 84.5 }
	]
};
const arm: Girth = { key: 'arm', label: 'Arm', points: [{ date: '2026-10-25', cm: 36 }] };

describe('weight trend', () => {
	it('writes the rate as the API does: two places in kg, one in lb', () => {
		expect(rateText(en, ready, 'metric')).toBe('−0.31 kg a week');
		expect(rateText(es, ready, 'metric')).toBe('−0,31 kg a week');
		expect(rateText(en, ready, 'imperial')).toBe('−0.7 lb a week');
	});

	it('has no rate when the API could not read one', () => {
		expect(rateText(en, needs, 'metric')).toBeNull();
	});

	it('draws faint weigh-ins as markers under the trend line', () => {
		const spec = weightChart(en, ready, 'metric');
		const [trend, raw] = spec.data.datasets;
		expect(trend.label).toBe('Trend (kg)');
		expect(trend.data).toEqual([81, 80.94, 80.82]);
		expect(raw.label).toBe('Weigh-in (kg)');
		expect(raw.data).toEqual([80.35, 80.4, 79.7]);
		expect(raw.showLine).toBe(false);
		expect(raw.borderColor).toContain('color-mix');
		expect(spec.label).toBe('Body weight: daily weigh-ins and trend');
	});
});

describe('girths', () => {
	it('gives the latest girth and its change since the first reading', () => {
		expect(girthSummary(en, waist, 'metric')).toEqual({
			latest: '84.5 cm',
			change: '−1.5 cm since Oct 25'
		});
		expect(girthSummary(en, waist, 'imperial')).toEqual({
			latest: '33.3 in',
			change: '−0.6 in since Oct 25'
		});
	});

	it('has no change for a single reading', () => {
		expect(girthSummary(en, arm, 'metric')).toEqual({ latest: '36.0 cm', change: null });
	});

	it('draws a small multiple without axes, fitted to the change', () => {
		const spec = girthChart(en, waist, 'metric');
		expect(spec.data.datasets[0].data).toEqual([86, 84.5]);
		expect(spec.data.datasets[0].label).toBe('Waist (cm)');
		expect(spec.showXLabels).toBeFalsy();
		expect(spec.showYLabels).toBeFalsy();
		expect(spec.beginAtZero).toBe(false);
	});
});
