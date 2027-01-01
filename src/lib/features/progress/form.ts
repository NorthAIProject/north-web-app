// The new check's form: what is typed in the person's own units, which fields
// each tape equation asks for, and the metric numbers the API is sent.

import type { components } from '#lib/api/generated/schema.js';
import { isImperial, KG_PER_POUND, CM_PER_INCH, lengthFromCm, massFromKg } from '#lib/units.js';
import type { Live, LiveInput, Profile } from './bodycomp.js';
import { live } from './bodycomp.js';
import type { Units } from './view.js';

type Schemas = components['schemas'];
export type CheckRequest = Omit<Schemas['ProgressCheckInput'], 'cadence'>;
export type BodyFatSetup = Schemas['BodyFatSetup'];

/** One number field: form name, the API's field-error key, label key, and the metric bounds the API accepts. */
export const fields = [
	{ name: 'height', field: 'height_cm', key: 'progress.m.height', kind: 'length', api: 'heightCm', min: 50, max: 250 },
	{ name: 'weight', field: 'weight_kg', key: 'progress.m.weight', kind: 'mass', api: 'weightKg', min: 20, max: 400 },
	{ name: 'waist', field: 'waist_cm', key: 'progress.m.waist', kind: 'length', api: 'waistCm', min: 40, max: 250 },
	{ name: 'waist_narrow', field: 'waist_narrow_cm', key: 'progress.m.waist_narrow', kind: 'length', api: 'waistNarrowCm', min: 40, max: 250 },
	{ name: 'neck', field: 'neck_cm', key: 'progress.m.neck', kind: 'length', api: 'neckCm', min: 20, max: 80 },
	{ name: 'hips', field: 'hips_cm', key: 'progress.m.hips', kind: 'length', api: 'hipsCm', min: 50, max: 250 },
	{ name: 'chest', field: 'chest_cm', key: 'progress.m.chest', kind: 'length', api: 'chestCm', min: 50, max: 250 },
	{ name: 'thigh', field: 'thigh_cm', key: 'progress.m.thigh', kind: 'length', api: 'thighCm', min: 25, max: 120 },
	{ name: 'arm', field: 'arm_cm', key: 'progress.m.arm', kind: 'length', api: 'armCm', min: 15, max: 80 }
] as const;

export type FieldName = (typeof fields)[number]['name'];
export type Values = Record<FieldName, string>;
export type Errors = Record<string, string>;

export const emptyValues = (): Values =>
	Object.fromEntries(fields.map((f) => [f.name, ''])) as Values;

/** Which fields are asked for, and which wait under "More measurements". */
export function layout(profile: Profile): { body: FieldName[]; tape: FieldName[]; more: FieldName[] } {
	const body: FieldName[] = ['height', 'weight'];
	if (profile === 'male') return { body, tape: ['waist', 'neck'], more: ['hips', 'chest', 'thigh', 'arm'] };
	if (profile === 'female') {
		return { body, tape: ['waist', 'waist_narrow', 'hips', 'neck'], more: ['chest', 'thigh', 'arm'] };
	}
	return { body, tape: ['waist'], more: ['hips', 'chest', 'thigh', 'arm'] };
}

/** A typed number, a comma accepted as the decimal mark: undefined when blank, NaN when unreadable. */
export function typed(raw: string): number | undefined {
	const s = raw.trim().replaceAll(',', '.');
	if (s === '') return undefined;
	return /^\d+\.?\d*$|^\.\d+$/.test(s) ? Number(s) : Number.NaN;
}

const toMetric = (kind: 'mass' | 'length', v: number, units: Units) =>
	isImperial(units) ? v * (kind === 'mass' ? KG_PER_POUND : CM_PER_INCH) : v;

/** A stored metric number as the form holds it. */
export function toField(kind: 'mass' | 'length', v: number, units: Units): string {
	const shown = kind === 'mass' ? massFromKg(v, units) : lengthFromCm(v, units);
	return shown.toFixed(1).replace(/\.0$/, '');
}

/** A field's bounds as whole numbers in the person's unit, just inside what the API accepts. */
export function boundsIn(f: (typeof fields)[number], units: Units): { low: number; high: number } {
	const shown = (v: number) => (f.kind === 'mass' ? massFromKg(v, units) : lengthFromCm(v, units));
	return { low: Math.ceil(shown(f.min)), high: Math.floor(shown(f.max)) };
}

type Numbers = Partial<Record<(typeof fields)[number]['api'], number>>;

/**
 * The form's numbers in metric. Only the fields on screen count: one typed
 * before the equation changed, and hidden since, is not sent.
 */
export function readValues(values: Values, profile: Profile, units: Units): { numbers: Numbers; errors: Errors } {
	const { body, tape, more } = layout(profile);
	const shown = new Set<string>([...body, ...tape, ...more]);
	const numbers: Numbers = {};
	const errors: Errors = {};
	for (const f of fields) {
		if (!shown.has(f.name)) continue;
		const v = typed(values[f.name]);
		if (v === undefined) continue;
		const metric = Math.round(toMetric(f.kind, v, units) * 10) / 10;
		if (Number.isNaN(v)) errors[f.field] = 'progress.error.number';
		else if (metric < f.min || metric > f.max) errors[f.field] = 'progress.error.range';
		else numbers[f.api] = metric;
	}
	return { numbers, errors };
}

/** What the live line says about the numbers so far; a blank weight or height falls back to the one on file. */
export function liveLine(
	values: Values,
	profile: Profile,
	units: Units,
	known: { weightKg?: number; heightCm?: number; adult: boolean }
): Live {
	const { numbers } = readValues(values, profile, units);
	const input: LiveInput = {
		...numbers,
		weightKg: numbers.weightKg ?? known.weightKg,
		heightCm: numbers.heightCm ?? known.heightCm,
		profile,
		adult: known.adult
	};
	return live(input);
}

/** What is saved. Nothing on this form is ever filled in from a photo, so the list of such fields is always empty. */
export function checkRequest(args: {
	measuredOn: string;
	numbers: Numbers;
	profile: Profile;
	poseState?: string;
	photoEstimateId?: string;
}): CheckRequest {
	const out: CheckRequest = { ...args.numbers, estimatedFields: [] };
	if (args.measuredOn) out.measuredOn = args.measuredOn;
	if (args.profile) out.equationProfile = args.profile;
	if (args.poseState) out.poseState = args.poseState;
	if (args.photoEstimateId) out.photoEstimateId = args.photoEstimateId;
	return out;
}

/**
 * What goes to the model beside the photos, named one by one: it must never
 * see a tape measurement, or the two could not be compared.
 */
export function bodyFatSetup(
	numbers: Numbers,
	profile: Profile,
	poseState: string,
	known: { weightKg?: number; heightCm?: number }
): BodyFatSetup {
	const out: BodyFatSetup = { poseState };
	const heightCm = numbers.heightCm ?? known.heightCm;
	const weightKg = numbers.weightKg ?? known.weightKg;
	if (heightCm) out.heightCm = heightCm;
	if (weightKg) out.weightKg = weightKg;
	if (profile) out.equationProfile = profile;
	return out;
}

const camel: Record<string, string> = { measuredOn: 'measured_on' };

/** The API's refusals, split into the step that holds the field. Keys no step knows go with the photos, where the message is shown whole. */
export function splitErrors(errors: Errors): { numbers: Errors; photos: Errors } {
	const known = new Set<string>(['measured_on', 'equation_profile', ...fields.map((f) => f.field)]);
	const out = { numbers: {} as Errors, photos: {} as Errors };
	for (const [key, message] of Object.entries(errors)) {
		const name = camel[key] ?? key;
		out[known.has(name) ? 'numbers' : 'photos'][name] = message;
	}
	return out;
}
