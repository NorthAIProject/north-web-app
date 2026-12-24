// The WebAuthn Related Origin Requests document, served at
// /.well-known/webauthn on the relying party's host (kheprios.com). A browser
// fetches it only when a page on another origin asks for a passkey with
// rpId kheprios.com, and allows the request if that origin is listed. It lets
// passkeys made on kheprios.com keep working from a second domain.
//
// Listing an origin here grants nothing by itself: the Go server still checks
// each ceremony's origin against its own relying-party config.

export type RelatedOrigins = { origins: string[] };

/**
 * Comma-separated origins → the document, or null when none is valid (the
 * route answers 404). Entries are reduced to their origin; anything that is
 * not an https URL is dropped, and duplicates collapse.
 */
export function relatedOrigins(value: string): RelatedOrigins | null {
	const origins: string[] = [];
	for (const part of value.split(',')) {
		const origin = toOrigin(part.trim());
		if (origin && !origins.includes(origin)) origins.push(origin);
	}
	return origins.length ? { origins } : null;
}

function toOrigin(value: string): string | null {
	if (!value) return null;
	let url: URL;
	try {
		url = new URL(value);
	} catch {
		return null;
	}
	return url.protocol === 'https:' ? url.origin : null;
}
