import { fail, redirect } from '@sveltejs/kit';
import { isApiError } from '#lib/api/errors.js';
import { unitsFor } from '#lib/features/progress/person.server.js';
import { formText } from '#lib/forms.js';
import { serverApi } from '#lib/server/api.js';
import type { Actions, PageServerLoad } from './$types';

// The hub: the latest check in short, the reminder, the comparison and the
// history. A new check is made on /app/progress/new, one check is read on
// /app/progress/{id}, and /app/progress/trends holds the charts and the scans.
export const load: PageServerLoad = async (event) => {
	event.depends('north:progress');
	const api = serverApi(event);
	const [checks, assist, units] = await Promise.all([
		api.GET('/progress/checks').then((r) => r.data!),
		api.GET('/progress/assist').then((r) => r.data!),
		unitsFor(event)
	]);
	return { checks, assist, units };
};

export const actions: Actions = {
	schedule: async (event) => {
		const data = await event.request.formData();
		const cadence = formText(data, 'cadence');
		await serverApi(event).PUT('/progress/schedule', { body: { cadence } });
		redirect(303, '/app/progress');
	},

	delete: async (event) => {
		const data = await event.request.formData();
		const checkID = formText(data, 'id');
		await serverApi(event).DELETE('/progress/checks/{checkID}', { params: { path: { checkID } } });
		redirect(303, '/app/progress');
	},

	// Every kept photo, with the words written about them. The numbers stay.
	wipe: async (event) => {
		await serverApi(event).DELETE('/progress/photos');
		redirect(303, '/app/progress');
	},

	compare: async (event) => {
		try {
			await serverApi(event).POST('/progress/compare');
		} catch (err) {
			if (!isApiError(err)) throw err;
			// Go: the page with the reason beside the button.
			const key =
				err.status === 422
					? 'progress.compare.need'
					: err.kind === 'unavailable'
						? 'progress.compare.unavailable'
						: err.status === 429
							? ''
							: 'progress.compare.failed';
			return fail(422, { compareError: key || err.message });
		}
		redirect(303, '/app/progress#progress-compare');
	}
};
