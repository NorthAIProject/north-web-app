import { describe, expect, it } from 'vitest';
import { createTranslator } from '#lib/i18n/index.js';
import {
	formatLength,
	formatLengthChange,
	formatMass,
	formatMassChange,
	lengthFromCm,
	lengthUnit,
	massFromKg,
	massUnit
} from './units';

const en = createTranslator('en', {}, {});
const pt = createTranslator('pt-PT', {}, {});

describe('units', () => {
	it('keeps metric values as they are, and reads anything unknown as metric', () => {
		expect(massFromKg(80, 'metric')).toBe(80);
		expect(massFromKg(80, undefined)).toBe(80);
		expect(massFromKg(80, 'stones')).toBe(80);
		expect(lengthFromCm(86, 'metric')).toBe(86);
		expect(massUnit('metric')).toBe('kg');
		expect(lengthUnit(null)).toBe('cm');
	});

	it('converts with the exact pound and inch', () => {
		expect(massFromKg(0.45359237, 'imperial')).toBeCloseTo(1, 12);
		expect(massFromKg(140, 'imperial')).toBeCloseTo(308.647, 3);
		expect(lengthFromCm(2.54, 'imperial')).toBeCloseTo(1, 12);
		expect(massUnit('imperial')).toBe('lb');
		expect(lengthUnit('imperial')).toBe('in');
	});

	it('converts before rounding, as the API writes its sentences', () => {
		expect(formatMass(en, 140, 'imperial')).toBe('308.6 lb');
		// 2.25 kg is 4.96 lb; rounding to 2.3 kg first would print 5.1.
		expect(formatMass(en, 2.25, 'imperial')).toBe('5.0 lb');
		expect(formatMassChange(en, -0.31, 'imperial')).toBe('−0.7 lb');
	});

	it('writes the locale decimal mark', () => {
		expect(formatMass(en, 80.82, 'metric')).toBe('80.8 kg');
		expect(formatMass(pt, 80.82, 'metric')).toBe('80,8 kg');
		expect(formatLength(pt, 86, 'imperial')).toBe('33,9 in');
	});

	it('signs a change with a true minus and drops the sign when it rounds to zero', () => {
		expect(formatMassChange(en, -0.31, 'metric')).toBe('−0.31 kg');
		expect(formatMassChange(en, 0.2, 'metric')).toBe('+0.20 kg');
		expect(formatMassChange(pt, 0.001, 'metric')).toBe('0,00 kg');
		expect(formatLengthChange(en, -1.5, 'metric')).toBe('−1.5 cm');
		expect(formatLengthChange(en, 0, 'imperial')).toBe('0.0 in');
	});
});
