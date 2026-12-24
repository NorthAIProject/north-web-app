import { parseUpload } from '#lib/features/planimport/server.js';
import type { Actions } from './$types';

// GET is the upload page; POST reads the file and shows the review here.
export const actions: Actions = {
	default: (event) => parseUpload(event, 'workout')
};
