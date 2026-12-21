import { serverApi } from '#lib/server/api.js';
import { rangeQuery, readOr404 } from '#lib/features/insights/load.js';
import type { PageServerLoad } from './$types';

// Training stats: GET /training-stats/strength (balance, plan and the monthly
// changes join it as their endpoints ship). Its range keys are the insights
// ones less today and yesterday, which the API reads as quarter.
export const load: PageServerLoad = async (event) => {
	event.depends('north:insights');
	const strength = await readOr404(
		async () =>
			(
				await serverApi(event).GET('/training-stats/strength', {
					params: { query: rangeQuery(event.url) }
				})
			).data!
	);
	// ?lift= (from Horizon's lift page) opens that lift's rep records.
	return { strength, focus: event.url.searchParams.get('lift') };
};
