import { describe, expect, it } from 'vitest';
import { answered, foundNote, waitingPlans } from './queue.js';

const workout = { name: 'Strength', days: [], unparsed: [] };
const meal = { draft: { name: 'Cut', days: [], unparsed: [] } } as never;

describe('waitingPlans', () => {
	it('reviews every plan in the file, the expected kind first', () => {
		expect(waitingPlans({ workout, meal }, 'meal').map((p) => p.kind)).toEqual(['meal', 'workout']);
		expect(waitingPlans({ workout, meal }, 'workout').map((p) => p.kind)).toEqual(['workout', 'meal']);
	});

	it('reviews the other kind when that is what the file is', () => {
		expect(waitingPlans({ meal }, 'workout').map((p) => p.kind)).toEqual(['meal']);
	});
});

describe('foundNote', () => {
	it('says only what the page did not already', () => {
		expect(foundNote(waitingPlans({ workout }, 'workout'), 'workout')).toBeUndefined();
		expect(foundNote(waitingPlans({ workout }, 'meal'), 'meal')).toBe('planimport.any.is_workout');
		expect(foundNote(waitingPlans({ workout, meal }, 'meal'), 'meal')).toBe('planimport.any.both');
	});
});

describe('answered', () => {
	it('keeps a refused workout with its reason', () => {
		const plan = waitingPlans({ workout }, 'workout')[0];
		const refused = { ...workout, name: 'Edited' };
		expect(answered(plan, { draft: refused, error: 'Pick a weekday.', errorKey: '' })).toEqual({
			kind: 'workout',
			draft: refused,
			error: { text: 'Pick a weekday.' }
		});
		expect(answered(plan, { draft: null, error: '', errorKey: 'planimport.err.expired' })).toBeUndefined();
	});

	it('shows a meal plan as the server recomputed it', () => {
		const plan = waitingPlans({ meal }, 'meal')[0];
		const review = { draft: { name: 'Recomputed' } };
		expect(answered(plan, { review })).toEqual({ kind: 'meal', view: review });
	});
});
