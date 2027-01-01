import { describe, expect, it } from 'vitest';
import { CM_PER_INCH, KG_PER_POUND } from '#lib/units.js';
import { live, weightAt, type Profile } from './bodycomp.js';
import vectors from './composition-vectors.fixtures.json';

type Vector = {
	name: string;
	weightKg?: number;
	heightCm?: number;
	equationProfile?: string;
	waistCm?: number;
	waistNarrowCm?: number;
	hipsCm?: number;
	neckCm?: number;
	want: { bmi?: number; waistToHeight?: number; tapePct?: number; unavailable?: string };
};

const round = (v: number | undefined, places: number) => (v === undefined ? undefined : Number(v.toFixed(places)));

describe('live', () => {
	for (const v of vectors as Vector[]) {
		const input = {
			...v,
			profile: (v.equationProfile ?? '') as Profile,
			adult: !v.want.unavailable
		};
		it(`matches the API: ${v.name}`, () => {
			const got = live(input);
			expect(round(got.bmi, 1)).toBe(v.want.bmi);
			expect(round(got.waistToHeight, 2)).toBe(v.want.waistToHeight);
			expect(round(got.tapePct, 1)).toBe(v.want.tapePct);
		});
	}

	it('gives the same answer for a person who reads pounds and inches', () => {
		const typed = { weight: 213.8, height: 71.7, waist: 35, neck: 15.6 };
		const got = live({
			weightKg: typed.weight * KG_PER_POUND,
			heightCm: typed.height * CM_PER_INCH,
			waistCm: typed.waist * CM_PER_INCH,
			neckCm: typed.neck * CM_PER_INCH,
			profile: 'male',
			adult: true
		});
		expect(got.bmi).toBeCloseTo(29.2, 1);
		expect(got.tapePct).toBeGreaterThan(17);
		expect(got.tapePct).toBeLessThan(18.5);
	});

	it('gives no tape estimate to someone who is not known to be an adult', () => {
		const got = live({ weightKg: 97, heightCm: 182, waistCm: 89, neckCm: 39.5, profile: 'male', adult: false });
		expect(got.tapePct).toBeUndefined();
		expect(round(got.bmi, 1)).toBe(29.3);
	});

	it("never uses the navel waist in the women's equation", () => {
		const got = live({ weightKg: 64, heightCm: 165, waistCm: 76, hipsCm: 96, neckCm: 33, profile: 'female', adult: true });
		expect(got.tapePct).toBeUndefined();
	});

	it('has no answer when the neck is wider than the waist', () => {
		expect(live({ heightCm: 180, waistCm: 40, neckCm: 45, profile: 'male', adult: true }).tapePct).toBeUndefined();
	});
});

describe('weightAt', () => {
	it('keeps lean mass and changes only fat', () => {
		const at = weightAt({ low: 76, high: 80 }, 20);
		expect(at.low).toBeCloseTo(95);
		expect(at.high).toBeCloseTo(100);
	});
});
