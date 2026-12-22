import { redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

// Browsers and crawlers ask for /favicon.ico whatever the page declares, and
// some of them only read a real .ico (16, 32 and 48 px), so the old path
// points at one rather than at the SVG.
export const GET: RequestHandler = () => {
	redirect(301, '/assets/brand/favicon.ico');
};
