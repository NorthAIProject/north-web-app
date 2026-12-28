import { describe, expect, it } from 'vitest';
import { newPlate, plateRequest, plateTotals, provenanceKey, type MealEstimate } from './meal-scan.js';

const estimate: MealEstimate = {
	name: 'Salmon bowl',
	confidence: 'medium',
	items: [
		{ name: 'Salmon', grams: 140, calories: 287, proteinG: 29, carbG: 0, fatG: 19 },
		{ name: 'Rice, cooked', grams: 180.4, calories: 228.5, proteinG: 5, carbG: 51, fatG: 0.5 },
		{ name: 'Oil', grams: 0.4, calories: 3.6, proteinG: 0, carbG: 0, fatG: 0.4 }
	],
	totals: { calories: 519.1, proteinG: 34, fatG: 19.9, carbG: 51 }
};

describe('a scanned plate', () => {
	it('goes back as it came when nothing was changed', () => {
		const plate = newPlate(estimate);
		expect(plateRequest(plate)?.items).toEqual(estimate.items);
		expect(plateTotals(plate).calories).toBeCloseTo(519.1);
	});

	it('scales one food by its new weight and leaves the others', () => {
		const plate = newPlate(estimate);
		plate.lines[0].grams = 70;
		const items = plateRequest(plate)!.items;
		expect(items[0]).toMatchObject({ grams: 70, calories: 143.5, proteinG: 14.5, fatG: 9.5 });
		expect(items[1]).toEqual(estimate.items[1]);
	});

	it.each([null, 0, 2001, NaN])('cannot be added with a weight of %s', (grams) => {
		const plate = newPlate(estimate);
		plate.lines[1].grams = grams;
		expect(plateRequest(plate)).toBeNull();
	});

	it('cannot be added once every food is taken off', () => {
		const plate = newPlate(estimate);
		plate.lines = [];
		expect(plateRequest(plate)).toBeNull();
	});

	it('keeps its id while it is edited, and a new scan gets its own', () => {
		const plate = newPlate(estimate);
		const first = plateRequest(plate)!.id;
		plate.lines[0].grams = 150;
		expect(plateRequest(plate)!.id).toBe(first);
		expect(newPlate(estimate).id).not.toBe(first);
	});

	it('calls anything short of medium a rough estimate', () => {
		expect(provenanceKey('high')).toBe('nutrition.scan.from.high');
		expect(provenanceKey('unheard of')).toBe('nutrition.scan.from.low');
	});
});
