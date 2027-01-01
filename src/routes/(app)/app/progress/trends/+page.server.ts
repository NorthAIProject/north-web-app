import { fail, redirect } from '@sveltejs/kit';
import { isApiError } from '#lib/api/errors.js';
import { unitsFor } from '#lib/features/progress/person.server.js';
import { typed } from '#lib/features/progress/form.js';
import { formText } from '#lib/forms.js';
import { serverApi } from '#lib/server/api.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	event.depends('north:progress');
	const api = serverApi(event);
	const [checks, scans, units] = await Promise.all([
		api.GET('/progress/checks', { params: { query: { limit: 52 } } }).then((r) => r.data!.checks),
		api.GET('/progress/scans').then((r) => r.data!.scans),
		unitsFor(event)
	]);
	return { checks, scans, units };
};

export const actions: Actions = {
	addScan: async (event) => {
		const errors: Record<string, string> = {};
		const data = await event.request.formData();
		const values = { scanned_on: formText(data, 'scanned_on'), method: formText(data, 'method'), body_fat_pct: formText(data, 'body_fat_pct') };
		const pct = typed(values.body_fat_pct);
		if (pct === undefined || Number.isNaN(pct)) {
			errors.body_fat_pct = 'progress.error.number';
			return fail(422, { values, errors });
		}
		try {
			await serverApi(event).POST('/progress/scans', {
				body: { scannedOn: values.scanned_on || undefined, method: values.method, bodyFatPct: pct }
			});
		} catch (err) {
			if (isApiError(err) && err.status === 422) return fail(422, { values, errors: err.fields });
			throw err;
		}
		redirect(303, '/app/progress/trends');
	},

	deleteScan: async (event) => {
		const data = await event.request.formData();
		await serverApi(event).DELETE('/progress/scans/{scanID}', { params: { path: { scanID: formText(data, 'id') } } });
		redirect(303, '/app/progress/trends');
	}
};
