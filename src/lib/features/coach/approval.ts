import type { MealEstimate } from '#lib/features/nutrition/meal-scan.js';
import type { Approval } from './stream.js';

/**
 * The plate an approval proposes, when that is all it proposes. Such a card
 * leaves the composer up: "the rice was 200 g" is how a plate is corrected, and
 * the server withdraws the old card when a message follows it.
 */
export function mealOf(approval: Approval | undefined): MealEstimate | undefined {
	return approval?.calls.length === 1 ? approval.calls[0].meal : undefined;
}
