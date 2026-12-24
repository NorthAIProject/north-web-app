import { GO_ORIGIN, NORTH_API_URL } from '$app/env/private';

// north-client answers on both public names. Cloudflare passes the browser's
// address on only when a Worker calls the zone it is serving; a call to another
// zone arrives from one shared address, and every visitor would share one
// sign-in limit. So a visit to rumosol.com calls north-client on rumosol.com.
// An explicit list: a host that is not on it never picks where calls go.
const defaultOrigin = 'https://kheprios.com';
const ownOrigins: Record<string, string> = { 'rumosol.com': 'https://rumosol.com' };

/** configured, moved to the visited zone. Local and test APIs are left alone. */
function inVisitedZone(configured: string, url: URL): string {
	const own = Object.hasOwn(ownOrigins, url.hostname) ? ownOrigins[url.hostname] : undefined;
	if (!own || !URL.canParse(configured) || new URL(configured).origin !== defaultOrigin)
		return configured;
	return own + configured.slice(defaultOrigin.length);
}

/** Where north-client's JSON API lives for a request to url (src/env.ts). */
export function apiBaseUrl(url: URL): string {
	return inVisitedZone(NORTH_API_URL, url);
}

/** True when cookies should carry Secure: anything not on plain localhost. */
export function secureCookies(url: URL): boolean {
	return url.protocol === 'https:';
}

/** Origin for the Go-owned paths, or '' when this server should not pass them through. */
export function goOrigin(url: URL): string {
	return inVisitedZone(GO_ORIGIN, url);
}
