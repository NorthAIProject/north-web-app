// Body weight trend and girths (GET /training-stats/body): the pure parts of
// the body section's trend panel. Weights arrive in kilograms and girths in
// centimetres; #lib/units turns them into the person's units.

import type { components } from '#lib/api/generated/schema.js';
import type { Translator } from '#lib/i18n/index.js';
import { formatLength, formatLengthChange, formatMassChange } from '#lib/units.js';
import { dayLabel } from '../strength/view.js';

type Schemas = components['schemas'];
export type BodyStats = Schemas['TrainingStatsBody'];
export type WeightStats = Schemas['TrainingStatsWeight'];
export type Girth = Schemas['TrainingStatsMeasurement'];

/** The body family's colour: the same token the body section's other charts use. */
export const BODY_COLOUR = 'var(--north-signal)';
/** Raw weigh-ins: the same hue, faint, so the trend line leads. */
export const RAW_COLOUR = 'color-mix(in oklch, var(--north-signal) 55%, transparent)';

/** "−0.31 kg a week": the trend's rate, or null when the API had too little to read one. */
export function rateText(
	i18n: Pick<Translator, 'tf' | 'decimal'>,
	weight: WeightStats,
	units: string
): string | null {
	if (weight.ratePerWeekKg === null || weight.ratePerWeekKg === undefined) return null;
	return i18n.tf('insights.body.trend.rate', formatMassChange(i18n, weight.ratePerWeekKg, units));
}

/** The girth now, and how far it has moved since the first reading in the window. */
export function girthSummary(
	i18n: Pick<Translator, 'decimal' | 'tf' | 'locale'>,
	girth: Girth,
	units: string
): { latest: string; change: string | null } {
	const first = girth.points[0];
	const last = girth.points.at(-1) ?? first;
	const latest = formatLength(i18n, last.cm, units);
	if (girth.points.length < 2) return { latest, change: null };
	return {
		latest,
		change: i18n.tf(
			'insights.body.measurements.change',
			formatLengthChange(i18n, last.cm - first.cm, units),
			dayLabel(i18n, first.date)
		)
	};
}
