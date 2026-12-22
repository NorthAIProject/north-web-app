import { serverApi } from '#lib/server/api.js';
import { rangeQuery, readOr404 } from '#lib/features/insights/load.js';
import type { PageServerLoad } from './$types';

// Go: internal/insights/handler.go body + bodyBody (GET /app/insights/body and its /body/body panels),
// plus the weight trend and girths of GET /training-stats/body.
export const load: PageServerLoad = async (event) => {
	event.depends('north:insights');
	const api = serverApi(event);
	const query = rangeQuery(event.url);
	// The trend panel is extra: if its read fails the page still renders, and
	// the panel says it could not load.
	const [view, trend] = await Promise.all([
		readOr404(async () => (await api.GET('/insights/body', { params: { query } })).data!),
		api
			.GET('/training-stats/body', { params: { query } })
			.then(({ data }) => data ?? null)
			.catch(() => null)
	]);
	return { view, trend };
};
