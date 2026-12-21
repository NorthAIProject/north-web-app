import { error } from '@sveltejs/kit';
import { WEBAUTHN_RELATED_ORIGINS } from '$app/env/private';
import { relatedOrigins } from '#lib/features/auth/related-origins.js';
import type { RequestHandler } from './$types';

// WebAuthn Related Origin Requests (src/lib/features/auth/related-origins.ts).
// Browsers require JSON at this exact path, with no redirect. Not a Go path
// (src/lib/server/edge.ts): only /.well-known/oauth-* and acme-challenge go there.
export const GET: RequestHandler = () => {
	const body = relatedOrigins(WEBAUTHN_RELATED_ORIGINS);
	if (!body) error(404, 'Not found');
	return Response.json(body);
};
