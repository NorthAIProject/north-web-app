import { describe, expect, it } from 'vitest';
import { bodyFatSetup, boundsIn, checkRequest, emptyValues, fields, layout, liveLine, readValues, splitErrors, toField, typed } from './form.js';

const values = (v: Partial<ReturnType<typeof emptyValues>>) => ({ ...emptyValues(), ...v });

describe('typed', () => {
	it('reads either decimal mark and refuses the rest', () => {
		expect(typed('39,5')).toBe(39.5);
		expect(typed(' 39.5 ')).toBe(39.5);
		expect(typed('')).toBeUndefined();
		for (const bad of ['-3', '1e9', 'abc', '1.2.3', '8 2']) expect(typed(bad)).toBeNaN();
	});
});

describe('readValues', () => {
	it('sends metric whatever was typed', () => {
		const { numbers } = readValues(values({ weight: '213.8', waist: '35', neck: '15.6' }), 'male', 'imperial');
		expect(numbers).toEqual({ weightKg: 97, waistCm: 88.9, neckCm: 39.6 });
		expect(readValues(values({ weight: '97' }), '', 'metric').numbers).toEqual({ weightKg: 97 });
	});

	it('leaves out a field the chosen equation no longer shows', () => {
		const v = values({ waist: '76', waist_narrow: '70', hips: '96', neck: '33' });
		expect(readValues(v, 'female', 'metric').numbers).toEqual({ waistCm: 76, waistNarrowCm: 70, hipsCm: 96, neckCm: 33 });
		expect(readValues(v, 'skip', 'metric').numbers).toEqual({ waistCm: 76, hipsCm: 96 });
	});

	it('names an unreadable field the way the API would', () => {
		expect(readValues(values({ neck: 'x' }), 'male', 'metric').errors).toEqual({ neck_cm: 'progress.error.number' });
	});
});

describe('layout', () => {
	it('always offers chest, which the figure on Today needs', () => {
		for (const p of ['male', 'female', 'skip', ''] as const) {
			const { tape, more } = layout(p);
			expect([...tape, ...more]).toContain('chest');
			expect([...tape, ...more]).toContain('hips');
		}
	});
});

describe('liveLine', () => {
	it('uses the weight and height on file until they are typed', () => {
		const known = { weightKg: 97, heightCm: 182, adult: true };
		expect(liveLine(emptyValues(), 'male', 'metric', known).bmi).toBeCloseTo(29.28, 2);
		expect(liveLine(values({ weight: '80' }), 'male', 'metric', known).bmi).toBeCloseTo(24.15, 2);
	});
});

describe('bodyFatSetup', () => {
	it('never carries a tape measurement', () => {
		const { numbers } = readValues(values({ height: '182', weight: '97', waist: '89', neck: '39.5', hips: '98' }), 'male', 'metric');
		expect(bodyFatSetup(numbers, 'male', 'relaxed', {})).toEqual({
			heightCm: 182,
			weightKg: 97,
			equationProfile: 'male',
			poseState: 'relaxed'
		});
	});
});

describe('checkRequest', () => {
	it('says no number came from a photo', () => {
		expect(checkRequest({ measuredOn: '', numbers: { waistCm: 89 }, profile: '' })).toEqual({ waistCm: 89, estimatedFields: [] });
	});
});

describe('splitErrors', () => {
	it('puts each refusal on its step and loses none', () => {
		const got = splitErrors({ measuredOn: 'a', neck_cm: 'b', photo_estimate_id: 'c', front: 'd', something_new: 'e' });
		expect(got.numbers).toEqual({ measured_on: 'a', neck_cm: 'b' });
		expect(got.photos).toEqual({ photo_estimate_id: 'c', front: 'd', something_new: 'e' });
	});
});

describe('toField', () => {
	it('shows a stored number in the unit it will be read in', () => {
		expect(toField('length', 182, 'metric')).toBe('182');
		expect(toField('length', 182, 'imperial')).toBe('71.7');
	});
});

describe('bounds', () => {
	it('refuses what the API would, and names bounds it would take, in either unit', () => {
		for (const units of ['metric', 'imperial']) {
			for (const f of fields) {
				const { low, high } = boundsIn(f, units);
				for (const [typedIn, ok] of [[low, true], [high, true], [low - 2, false], [high + 2, false]] as const) {
					const { numbers, errors } = readValues(values({ [f.name]: String(typedIn) }), 'female', units);
					expect(errors[f.field], `${f.name} ${typedIn} ${units}`).toBe(ok ? undefined : 'progress.error.range');
					expect(f.api in numbers).toBe(ok);
				}
			}
		}
	});
});
