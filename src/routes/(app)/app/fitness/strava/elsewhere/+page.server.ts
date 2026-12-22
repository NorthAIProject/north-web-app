import { redirect } from '@sveltejs/kit';
import { stravaElsewhere } from '#lib/rumosol-exceptions.js';
import type { PageServerLoad } from './$types';

// Where ../connect sends people on a site Strava does not know. Reached
// anywhere else, it is just the connect link.
export const load: PageServerLoad = ({ url }) => {
	const site = stravaElsewhere(url);
	if (!site) redirect(303, '/app/fitness/strava/connect');
	return { connectUrl: `${site}/app/fitness/strava/connect` };
};
