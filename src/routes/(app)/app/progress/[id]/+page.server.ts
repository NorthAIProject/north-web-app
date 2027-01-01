import { error, redirect, type RequestEvent } from '@sveltejs/kit';
import { unitsFor } from '#lib/features/progress/person.server.js';
import { serverApi } from '#lib/server/api.js';
import type { Actions, PageServerLoad } from './$types';

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function checkID(event: Pick<RequestEvent, 'params'>): string {
	const id = event.params.id ?? '';
	if (!uuidPattern.test(id)) error(404, 'Not found.');
	return id;
}

// One check's result. The API has no read for a single check, so it is found
// in the newest 52, which is also as far back as the trends reach.
export const load: PageServerLoad = async (event) => {
	event.depends('north:progress');
	const id = checkID(event);
	const [{ data }, units] = await Promise.all([
		serverApi(event).GET('/progress/checks', { params: { query: { limit: 52 } } }),
		unitsFor(event)
	]);
	const checks = data!.checks;
	const at = checks.findIndex((c) => c.id === id);
	if (at < 0) error(404, 'Not found.');
	return { check: checks[at], older: checks.at(at + 1), units };
};

export const actions: Actions = {
	delete: async (event) => {
		await serverApi(event).DELETE('/progress/checks/{checkID}', { params: { path: { checkID: checkID(event) } } });
		redirect(303, '/app/progress');
	}
};
