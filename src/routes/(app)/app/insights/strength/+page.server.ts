import { isApiError } from '#lib/api/errors.js';
import { serverApi } from '#lib/server/api.js';
import { rangeQuery } from '#lib/features/insights/load.js';
import { isMonth } from '#lib/features/insights/strength/changes.js';
import type { PageServerLoad } from './$types';

// Training stats: four reads, each answering one question of its own.
//   GET /training-stats/changes   what changed (?month=)
//   GET /training-stats/plan      did I do the plan (12 weeks)
//   GET /training-stats/strength  is it working (?range=)
//   GET /training-stats/balance   where did the work go (8 weeks)
// They are read side by side, and a read that fails leaves its panel saying
// so (null) while the rest of the page renders.
// A lapsed session still goes where it always went; anything else is the panel's to say.
function orNull<T>(read: Promise<{ data?: T }>): Promise<T | null> {
	return read
		.then(({ data }) => data ?? null)
		.catch((err: unknown) => {
			if (isApiError(err) && err.status === 401) throw err;
			return null;
		});
}

export const load: PageServerLoad = async (event) => {
	event.depends('north:insights');
	const api = serverApi(event);
	const monthParam = event.url.searchParams.get('month');
	const month = isMonth(monthParam) ? monthParam : undefined;
	const [changes, plan, strength, balance] = await Promise.all([
		orNull(api.GET('/training-stats/changes', { params: { query: month ? { month } : {} } })),
		orNull(api.GET('/training-stats/plan', { params: { query: { weeks: 12 } } })),
		orNull(api.GET('/training-stats/strength', { params: { query: rangeQuery(event.url) } })),
		orNull(api.GET('/training-stats/balance', { params: { query: { weeks: 8 } } }))
	]);
	return {
		changes,
		plan,
		strength,
		balance,
		// The month asked for, so the month control still works when its read failed.
		month: month ?? null,
		range: event.url.searchParams.get('range'),
		// ?lift= (from Horizon's lift page) opens that lift's rep records.
		focus: event.url.searchParams.get('lift')
	};
};
