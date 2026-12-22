// What rumosol.com cannot do yet because a provider or the API only knows
// kheprios.com. One function per exception, each removable on its own: delete
// it, let the type checker list its callers, and drop the copy named beside it.
// Every other address (kheprios.com, localhost, previews) gets today's flow.

/** The address the providers know. */
const knownSite = 'https://kheprios.com';

/** Any URL, page.url's read-only one included. */
type Visited = Pick<URL, 'hostname'>;

function onRumosol(url: Visited): boolean {
	return url.hostname === 'rumosol.com';
}

/**
 * The site Google sign-in must start on, or '' for this one.
 * Remove when https://rumosol.com/auth/google/callback is listed on the OAuth
 * client in the Google console. Copy: auth.alt.google.elsewhere.
 */
export function googleElsewhere(url: Visited): string {
	return onRumosol(url) ? knownSite : '';
}

/**
 * The site Strava must be connected on, or '' for this one.
 * Remove when Strava accepts rumosol.com as a callback domain, together with
 * the page /app/fitness/strava/elsewhere. Copy: fitness.strava.elsewhere.*.
 */
export function stravaElsewhere(url: Visited): string {
	return onRumosol(url) ? knownSite : '';
}

/**
 * True where the API refuses passkeys. The browser would create one before the
 * refusal and leave it orphaned, so the buttons stay hidden.
 * Remove when WEBAUTHN_RP_ORIGINS on the API lists https://rumosol.com.
 */
export function passkeysRefused(url: Visited): boolean {
	return onRumosol(url);
}
