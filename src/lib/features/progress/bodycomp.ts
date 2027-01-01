// The form's live line: BMI, waist to height and the tape estimate, worked out
// in the browser while someone types. The saved result always comes from the
// API; this repeats north-client internal/progresschecks/bodycomp, and both are
// held to the same file (composition-vectors.fixtures.json, a copy of that
// package's testdata/composition_vectors.json).

/** Which tape equation applies; '' means nobody chose one yet. */
export type Profile = 'male' | 'female' | 'skip' | '';

export const profiles = ['male', 'female', 'skip'] as const;

export type LiveInput = {
	weightKg?: number;
	heightCm?: number;
	profile: Profile;
	/** At the navel, which is where the men's equation measures. */
	waistCm?: number;
	/** At the narrowest point, which is where the women's equation measures. */
	waistNarrowCm?: number;
	hipsCm?: number;
	neckCm?: number;
	/** The tape equations were made for adults. */
	adult: boolean;
};

export type Live = { bmi?: number; waistToHeight?: number; tapePct?: number };

/** Outside these something was misread, so there is no answer, not a clamped one. */
const MIN_PCT = 3;
const MAX_PCT = 65;

export function live(input: LiveInput): Live {
	const out: Live = {};
	const height = input.heightCm ?? 0;
	if (!(height > 0)) return out;
	if (input.weightKg && input.weightKg > 0) out.bmi = input.weightKg / (height / 100) ** 2;
	if (input.waistCm && input.waistCm > 0) out.waistToHeight = input.waistCm / height;
	if (input.adult) out.tapePct = navy(input, height);
	return out;
}

function navy(t: LiveInput, height: number): number | undefined {
	if (!t.neckCm) return undefined;
	let girth: number;
	let density: number;
	if (t.profile === 'male' && t.waistCm) {
		girth = t.waistCm - t.neckCm;
		density = 1.0324 - 0.19077 * Math.log10(girth) + 0.15456 * Math.log10(height);
	} else if (t.profile === 'female' && t.waistNarrowCm && t.hipsCm) {
		girth = t.waistNarrowCm + t.hipsCm - t.neckCm;
		density = 1.29579 - 0.35004 * Math.log10(girth) + 0.221 * Math.log10(height);
	} else {
		return undefined;
	}
	if (!(girth > 0) || !(density > 0)) return undefined;
	const pct = 495 / density - 450;
	return pct >= MIN_PCT && pct <= MAX_PCT ? pct : undefined;
}

/** The equations' published standard errors, in points, as in bodycomp.go. */
const MALE_ERROR = 3.5;
const FEMALE_ERROR = 4;

/** A tape estimate as the range it stands for. */
export function tapeRange(pct: number, profile: Profile): { low: number; high: number } {
	const error = profile === 'female' ? FEMALE_ERROR : MALE_ERROR;
	return { low: Math.max(MIN_PCT, pct - error), high: Math.min(MAX_PCT, pct + error) };
}

/** What someone would weigh at a body fat level if only fat changed. */
export function weightAt(leanKg: { low: number; high: number }, pct: number): { low: number; high: number } {
	const keep = 1 - pct / 100;
	return { low: leanKg.low / keep, high: leanKg.high / keep };
}
