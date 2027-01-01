import { personFor, unitsFor } from '#lib/features/progress/person.server.js';
import { serverApi } from '#lib/server/api.js';
import type { PageServerLoad } from './$types';

// A new check. It is saved from the browser through /api, so photos go from
// the page's memory to the API without passing through a form action.
export const load: PageServerLoad = async (event) => {
	const api = serverApi(event);
	const [checks, assist, person, units] = await Promise.all([
		api.GET('/progress/checks').then((r) => r.data!.checks),
		api.GET('/progress/assist').then((r) => r.data!),
		personFor(event),
		unitsFor(event)
	]);
	return { checks, assist, person, units };
};
