// The body trend panel's chart specs (drawn by BodyTrendChart).

import type { Translator } from '#lib/i18n/index.js';
import { lineWithMarkers, type ChartSpec } from '#lib/features/viz/chartjs.js';
import { lengthFromCm, lengthUnit, massFromKg, massUnit } from '#lib/units.js';
import { dayLabel, round1 } from '../strength/view.js';

/** Two places: the API's own, so a trend moving 0.03 kg a day draws a slope, not stairs. */
const round2 = (v: number) => Math.round(v * 100) / 100;
import { BODY_COLOUR, RAW_COLOUR, type Girth, type WeightStats } from './trend.js';

/** Daily weigh-ins as faint dots under the bold trend line. */
export function weightChart(
	i18n: Pick<Translator, 't' | 'tf' | 'locale'>,
	weight: WeightStats,
	units: string
): ChartSpec {
	const unit = massUnit(units);
	// trend carries one point per day in raw, in the same order.
	const trendByDate = new Map(weight.trend.map((p) => [p.date, p.kg]));
	return lineWithMarkers('stats-body-weight', {
		labels: weight.raw.map((p) => dayLabel(i18n, p.date)),
		line: {
			label: i18n.tf('insights.body.trend.chart.trend', unit),
			values: weight.raw.map((p) => {
				const kg = trendByDate.get(p.date);
				return kg === undefined ? null : round2(massFromKg(kg, units));
			}),
			colour: BODY_COLOUR
		},
		markers: {
			label: i18n.tf('insights.body.trend.chart.raw', unit),
			values: weight.raw.map((p) => round2(massFromKg(p.kg, units))),
			colour: RAW_COLOUR,
			radius: 2.5
		},
		title: i18n.t('insights.body.trend.chart.title')
	});
}

/** One girth's small multiple: a bare line with a dot per reading, its axis fitted to the change. */
export function girthChart(
	i18n: Pick<Translator, 'tf' | 'locale'>,
	girth: Girth,
	units: string
): ChartSpec {
	const label = i18n.tf('insights.body.measurements.chart', girth.label, lengthUnit(units));
	return {
		id: `stats-girth-${girth.key.replace(/[^a-z0-9]+/gi, '-')}`,
		variant: 'line',
		class: 'h-20 w-full',
		label,
		data: {
			labels: girth.points.map((p) => dayLabel(i18n, p.date)),
			datasets: [
				{
					label,
					data: girth.points.map((p) => round1(lengthFromCm(p.cm, units))),
					borderWidth: 2,
					pointRadius: 2.5,
					borderColor: BODY_COLOUR,
					backgroundColor: BODY_COLOUR
				}
			]
		},
		beginAtZero: false
	};
}
