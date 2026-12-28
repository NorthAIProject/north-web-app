// A plate read off a photo, while the person corrects it. Pure: the component
// holds the state, and the server works out the calories again when it is added.

import type { components } from '#lib/api/generated/schema.js';

export type MealEstimate = components['schemas']['MealEstimate'];
export type MealEstimateItem = components['schemas']['MealEstimateItem'];
export type LogEstimateRequest = components['schemas']['LogEstimateRequest'];
type Macros = components['schemas']['Macros'];

/** What the server takes for one food's weight. */
export const MIN_GRAMS = 1;
export const MAX_GRAMS = 2000;

export type PlateLine = {
	key: number;
	estimated: MealEstimateItem;
	/** What is in the field: null while it is empty. */
	grams: number | null;
};

export type Plate = {
	/** Made once a scan and sent again on every retry of Add, so a lost answer cannot log the plate twice. */
	id: string;
	name: string;
	confidence: string;
	notes: string;
	lines: PlateLine[];
};

/** A weight as the field shows it. A trace of oil is still a gram. */
const shown = (grams: number) => Math.max(1, Math.round(grams));

export function newPlate(estimate: MealEstimate, id: string = crypto.randomUUID()): Plate {
	return {
		id,
		name: estimate.name,
		confidence: estimate.confidence,
		notes: estimate.notes ?? '',
		lines: estimate.items.map((item, key) => ({ key, estimated: item, grams: shown(item.grams) }))
	};
}

/** The food at the weight in the field, or null while that is no weight. */
export function lineItem({ estimated, grams }: PlateLine): MealEstimateItem | null {
	if (grams === null || !Number.isFinite(grams) || grams < MIN_GRAMS || grams > MAX_GRAMS || estimated.grams <= 0) return null;
	// Untouched, it goes back exactly as it came.
	if (grams === shown(estimated.grams)) return estimated;
	const factor = grams / estimated.grams;
	return {
		name: estimated.name,
		grams,
		calories: estimated.calories * factor,
		proteinG: estimated.proteinG * factor,
		carbG: estimated.carbG * factor,
		fatG: estimated.fatG * factor,
		...(estimated.alcoholG === undefined ? {} : { alcoholG: estimated.alcoholG * factor })
	};
}

export function plateTotals(plate: Plate): Macros {
	const sum: Macros = { calories: 0, proteinG: 0, fatG: 0, carbG: 0 };
	for (const line of plate.lines) {
		const item = lineItem(line);
		if (!item) continue;
		sum.calories += item.calories;
		sum.proteinG += item.proteinG;
		sum.fatG += item.fatG;
		sum.carbG += item.carbG;
	}
	return sum;
}

/** The plate to add, or null while there is nothing on it or a weight is missing. */
export function plateRequest(plate: Plate): LogEstimateRequest | null {
	const items = plate.lines.map(lineItem).filter((item) => item !== null);
	if (items.length === 0 || items.length !== plate.lines.length) return null;
	return { id: plate.id, name: plate.name, items };
}

/** The line under a plate that says where its numbers come from. */
export function provenanceKey(confidence: string): string {
	return confidence === 'high' || confidence === 'medium' ? `nutrition.scan.from.${confidence}` : 'nutrition.scan.from.low';
}
