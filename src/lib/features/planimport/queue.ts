// The plans one file held, waiting to be reviewed one after the other.

import type { WorkoutDraft } from '#lib/features/training/types.js';
import type { Message, MealReview } from './server.js';

/** What a file can be a plan of. */
export type PlanKind = 'workout' | 'meal';

/** A file's plans as the parse action returns them. */
export type ParsedPlans = { workout?: WorkoutDraft; meal?: MealReview; unread?: string };

export type Waiting =
	| { kind: 'workout'; draft: WorkoutDraft; error?: Message }
	| { kind: 'meal'; view: MealReview };

/** The plans found, the kind the page is about first. */
export function waitingPlans(found: ParsedPlans, expected: PlanKind): Waiting[] {
	const all: Waiting[] = [];
	if (found.workout) all.push({ kind: 'workout', draft: found.workout });
	if (found.meal) all.push({ kind: 'meal', view: found.meal });
	return all.sort((a, b) => Number(b.kind === expected) - Number(a.kind === expected));
}

/**
 * The catalogue key of what to say above the first review: that a second plan
 * follows, or that the plan is not the kind the page is about.
 */
export function foundNote(waiting: Waiting[], expected: PlanKind): string | undefined {
	if (waiting.length > 1) return 'planimport.any.both';
	const [only] = waiting;
	return only && only.kind !== expected ? `planimport.any.is_${only.kind}` : undefined;
}

type WorkoutRefusal = { draft: WorkoutDraft | null; error: string; errorKey: string };

/** A review as the server answered it, still unsaved: undefined when the draft itself was lost. */
export function answered(plan: Waiting, data: Record<string, unknown> | undefined): Waiting | undefined {
	if (plan.kind === 'meal') {
		const view = data?.review as MealReview | undefined;
		return view && { kind: 'meal', view };
	}
	const refusal = data as WorkoutRefusal | undefined;
	if (!refusal?.draft) return undefined;
	return {
		kind: 'workout',
		draft: refusal.draft,
		error: refusal.errorKey ? { key: refusal.errorKey } : { text: refusal.error }
	};
}
