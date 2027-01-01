// What the progress pages show, over the JSON API: a check's chips and photos,
// its composition in words, and the points of its trends.

import type { components } from '#lib/api/generated/schema.js';
import { formatTime } from '#lib/components/khepri/dates.js';
import type { Translator } from '#lib/i18n/index.js';
import { formatMass, lengthFromCm, lengthUnit, massFromKg, massUnit } from '#lib/units.js';
import type { TrendPoint } from './trend.js';

type Schemas = components['schemas'];
export type ApiCheck = Schemas['ProgressCheck'];
export type ApiChecks = Schemas['ProgressChecks'];
export type ApiAssist = Schemas['ProgressAssist'];
export type Composition = Schemas['BodyComposition'];
export type Scan = Schemas['BodyScan'];

/** Poses in order; required marks the two a complete check needs (Go Poses). */
export const poses = [
	{ name: 'front', required: true },
	{ name: 'side', required: true },
	{ name: 'back', required: false }
] as const;
export type Pose = (typeof poses)[number]['name'];

export const cadences = ['weekly', 'biweekly', 'monthly', ''] as const;

/** progress.Chip */
export type Chip = { key: string; value: string; delta: string; carried: boolean };
/** progress.Photo: URL is the app's /media route, which signs it. */
export type Photo = { pose: string; url: string };
/** progress.Check */
export type Check = {
	id: string;
	date: string;
	/** The body fat range, when there is one. */
	range: string;
	chips: Chip[];
	photos: Photo[];
	assisted: boolean;
	complete: boolean;
};

/** progress.Assist */
export type Assist = { available: boolean; label: string; own: boolean };

/** The numbers a check can hold, in the order the history shows them. */
export const measurements = [
	{ key: 'progress.m.weight', kind: 'mass', api: 'weightKg' },
	{ key: 'progress.m.waist', kind: 'length', api: 'waistCm' },
	{ key: 'progress.m.waist_narrow', kind: 'length', api: 'waistNarrowCm' },
	{ key: 'progress.m.neck', kind: 'length', api: 'neckCm' },
	{ key: 'progress.m.hips', kind: 'length', api: 'hipsCm' },
	{ key: 'progress.m.chest', kind: 'length', api: 'chestCm' },
	{ key: 'progress.m.thigh', kind: 'length', api: 'thighCm' },
	{ key: 'progress.m.arm', kind: 'length', api: 'armCm' }
] as const;

export type Units = string | null | undefined;

const convert = (kind: 'mass' | 'length', v: number, units: Units) =>
	kind === 'mass' ? massFromKg(v, units) : lengthFromCm(v, units);
const unitOf = (kind: 'mass' | 'length', units: Units) => (kind === 'mass' ? massUnit(units) : lengthUnit(units));

/** A date-only "2006-01-02" in a Go layout, read as the calendar day it names. */
export function dateOnly(locale: string, ymd: string, layout: string): string {
	return formatTime(locale, `${ymd}T12:00:00Z`, layout, 'UTC');
}

/** The reader's local date, YYYY-MM-DD (Go localDate). */
export function localToday(timeZone: string | undefined, now = new Date()): string {
	try {
		return new Intl.DateTimeFormat('en-CA', { timeZone: timeZone || undefined, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
	} catch {
		return now.toISOString().slice(0, 10);
	}
}

/** readNumber: one decimal in the reader's mark, a trailing ".0" dropped. */
export function readNumber(i18n: Translator, v: number): string {
	const s = i18n.decimal(v, 1);
	return s.replace(/[.,]0$/, '');
}

/** delta: a change with its sign; no change is not shown. */
export function delta(i18n: Translator, d: number): string {
	d = Math.round(d * 10) / 10;
	if (d > 0) return '+' + readNumber(i18n, d);
	if (d < 0) return '−' + readNumber(i18n, -d);
	return '';
}

/** "18–21%": body fat is only ever shown as a range. */
export function percentRange(i18n: Translator, r: { low: number; high: number }): string {
	// Rounded here, as the API rounds the combined range: i18n.decimal takes a half to the even number.
	return `${i18n.decimal(Math.round(r.low), 0)}–${i18n.decimal(Math.round(r.high), 0)}%`;
}

/** "76.6–83.4 kg", in the person's unit. */
export function massRange(i18n: Translator, r: { low: number; high: number }, units: Units): string {
	return `${i18n.decimal(massFromKg(r.low, units), 1)}–${formatMass(i18n, r.high, units)}`;
}

/** pageCheck: a check as the history shows it, each number against the one before. */
export function pageCheck(i18n: Translator, c: ApiCheck, older: ApiCheck | undefined, units: Units): Check {
	const fat = c.composition?.bodyFat;
	const out: Check = {
		id: c.id,
		date: dateOnly(i18n.locale, c.measuredOn, '2 Jan 2006'),
		range: fat ? percentRange(i18n, fat) : '',
		chips: [],
		photos: c.photos.map((p) => ({ pose: p.pose, url: `/app/media/${p.mediaId}` })),
		assisted: c.source === 'assisted',
		complete: c.complete
	};
	for (const m of measurements) {
		const v = c[m.api];
		if (v == null) continue;
		const shown = convert(m.kind, v, units);
		const chip: Chip = { key: m.key, value: `${readNumber(i18n, shown)} ${unitOf(m.kind, units)}`, delta: '', carried: false };
		if (m.kind === 'mass' && c.weightCarried) {
			chip.carried = true;
		} else if (older) {
			const was = older[m.api];
			if (was != null && (m.kind !== 'mass' || !older.weightCarried)) chip.delta = delta(i18n, shown - convert(m.kind, was, units));
		}
		out.chips.push(chip);
	}
	return out;
}

/** lastPhotos: per pose, the newest photo any check has. */
export function lastPhotos(checks: Pick<Check, 'photos'>[]): Photo[] {
	const out: Photo[] = [];
	for (const pose of poses) {
		for (const c of checks) {
			const p = c.photos.find((x) => x.pose === pose.name);
			if (p) {
				out.push(p);
				break;
			}
		}
	}
	return out;
}

/** An open string's text under a prefix, or the fallback for a value this build does not know. */
export function openText(i18n: Translator, prefix: string, value: string | undefined, fallback = ''): string {
	const key = `${prefix}.${value}`;
	return value && i18n.has(key) ? i18n.t(key) : fallback;
}

/** The waist-to-height band as the numbers that bound it: a position, not a verdict. */
export function waistBand(i18n: Translator, ratio: number): string {
	if (ratio < 0.5) return i18n.tf('progress.whtr.under', i18n.decimal(0.5, 2));
	if (ratio < 0.6) return `${i18n.decimal(0.5, 2)}–${i18n.decimal(0.59, 2)}`;
	return i18n.tf('progress.whtr.over', i18n.decimal(0.6, 2));
}

/** Everything the summary and the result page say about a composition, in words. */
export function compositionTiles(i18n: Translator, c: Composition, units: Units) {
	const tiles: { id: string; label: string; value: string; note: string }[] = [];
	if (c.bmi != null) {
		const band = openText(i18n, 'day.bmi', c.bmiBand);
		tiles.push({ id: 'bmi', label: i18n.t('progress.bmi'), value: i18n.decimal(c.bmi, 1), note: band && `${band}*` });
	}
	if (c.waistToHeight != null) {
		tiles.push({
			id: 'whtr',
			label: i18n.t('progress.whtr'),
			value: i18n.decimal(c.waistToHeight, 2),
			note: waistBand(i18n, c.waistToHeight)
		});
	}
	if (c.leanKg) {
		tiles.push({ id: 'lean', label: i18n.t('progress.lean'), value: massRange(i18n, c.leanKg, units), note: i18n.t('progress.lean.note') });
	}
	if (c.ffmi) {
		tiles.push({
			id: 'ffmi',
			label: i18n.t('progress.ffmi'),
			value: `${i18n.decimal(c.ffmi.low, 1)}–${i18n.decimal(c.ffmi.high, 1)}`,
			note: i18n.t('progress.ffmi.note')
		});
	}
	return tiles;
}

export const metrics = ['fat', 'waist', 'weight', 'lean'] as const;
export type Metric = (typeof metrics)[number];

/** Flexed photos read differently, so the two poses never share a trend. */
export function inPose(c: ApiCheck, pose: 'relaxed' | 'flexed'): boolean {
	return pose === 'flexed' ? c.poseState === 'flexed' : c.poseState !== 'flexed';
}

/** One metric of every check that has it, in the person's units. A plain number is a range of no width. */
export function trendPoints(checks: ApiCheck[], metric: Metric, units: Units): TrendPoint[] {
	const out: TrendPoint[] = [];
	for (const c of checks) {
		const at = (low: number, high: number, basis?: string) => out.push({ id: c.id, date: c.measuredOn, low, high, basis });
		const fat = c.composition?.bodyFat;
		const basis = [fat?.source, c.photoEstimate?.model].filter(Boolean).join(' ');
		const lean = c.composition?.leanKg;
		if (metric === 'fat' && fat) at(fat.low, fat.high, basis);
		if (metric === 'lean' && lean) at(massFromKg(lean.low, units), massFromKg(lean.high, units), basis);
		if (metric === 'waist' && c.waistCm != null) at(lengthFromCm(c.waistCm, units), lengthFromCm(c.waistCm, units));
		// A carried weight was not read on the day, so it is no point of its own.
		if (metric === 'weight' && c.weightKg != null && !c.weightCarried) {
			at(massFromKg(c.weightKg, units), massFromKg(c.weightKg, units));
		}
	}
	return out;
}

export const metricUnit = (metric: Metric, units: Units) =>
	metric === 'fat' ? '%' : metric === 'waist' ? lengthUnit(units) : massUnit(units);

/** A point's value as text: "18–21%", "89 cm", "76.6–83.4 kg". */
export function pointText(i18n: Translator, p: { low: number; high: number }, metric: Metric, units: Units): string {
	if (metric === 'fat') return percentRange(i18n, p);
	const unit = metricUnit(metric, units);
	if (p.low === p.high) return `${readNumber(i18n, p.low)} ${unit}`;
	return `${i18n.decimal(p.low, 1)}–${i18n.decimal(p.high, 1)} ${unit}`;
}
