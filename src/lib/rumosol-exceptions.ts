// What rumosol.com cannot do yet because a provider only knows kheprios.com.
// One function per exception, each removable on its own: delete
// it, let the type checker list its callers, and drop the copy named beside it.
// Every other address (kheprios.com, localhost, previews) gets today's flow.

/** The address Strava knows. */
const knownSite = 'https://kheprios.com';

/** Any URL, page.url's read-only one included. */
type Visited = Pick<URL, 'hostname'>;

function onRumosol(url: Visited): boolean {
	return url.hostname === 'rumosol.com';
}

/**
 * The site Strava must be connected on, or '' for this one.
 * Remove when Strava accepts rumosol.com as a callback domain, together with
 * the page /app/fitness/strava/elsewhere. Copy: fitness.strava.elsewhere.*.
 */
export function stravaElsewhere(url: Visited): string {
	return onRumosol(url) ? knownSite : '';
}
