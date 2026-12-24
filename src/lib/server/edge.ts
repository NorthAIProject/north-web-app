// The paths north-client keeps serving after the web moves to SvelteKit: its
// JSON API, the MCP endpoint and its OAuth server, the health ingest, the
// webhooks, and the ACME challenges cert-manager answers to renew the origin's
// certificate (HTTP-01). On Cloudflare the Worker runs for the whole host, so it hands these
// straight to the Go origin before doing any SvelteKit work.
//
// Prefixes are matched exactly, because neighbours belong to SvelteKit:
// /api/<x> is this app's proxy, /oauth/authorize is the consent page, and
// /.well-known/apple-app-site-association and /.well-known/webauthn are
// served here.

const goExact = new Set(['/mcp', '/healthz', '/oauth/token', '/oauth/register', '/oauth/revoke']);

const goPrefixes = [
	'/api/v1/',
	'/mcp/',
	'/.well-known/oauth-',
	'/.well-known/acme-challenge/',
	'/ingest/',
	'/webhooks/',
	'/internal/metrics'
];

export function isGoPath(pathname: string): boolean {
	return goExact.has(pathname) || pathname === '/api/v1' || goPrefixes.some((p) => pathname.startsWith(p));
}

/** The same request, sent to the Go origin. Streams both ways; redirects are the client's to follow. */
export function toGo(request: Request, origin: string): Promise<Response> {
	const url = new URL(request.url);
	const target = new URL(url.pathname + url.search, origin);
	return fetch(new Request(target, request), { redirect: 'manual' });
}

/**
 * A Go page loaded before the move keeps polling its htmx partials (the bell,
 * the streak), which no longer exist. This app never sends HX-Request, so any
 * request carrying it comes from such a page: answer with htmx's refresh
 * header and the tab reloads into SvelteKit instead of polling into 404s.
 */
export function staleHtmxPage(request: Request): Response | undefined {
	if (request.headers.get('hx-request') !== 'true') return undefined;
	return new Response(null, { status: 200, headers: { 'HX-Refresh': 'true', 'Cache-Control': 'no-store' } });
}

/**
 * Plain http reaches the Worker as-is (Cloudflare does not upgrade it), where
 * the Go ingress used to redirect it. Over http the Secure session cookie is
 * never stored, passkeys refuse to run and Google rejects the callback, so
 * every non-loopback http request moves to https first, method and body kept.
 */
export function toHttps(url: URL): Response | undefined {
	if (url.protocol !== 'http:') return undefined;
	const host = url.hostname;
	if (host === 'localhost' || host === '127.0.0.1' || host === '[::1]') return undefined;
	const target = new URL(url);
	target.protocol = 'https:';
	return new Response(null, { status: 308, headers: { Location: target.href } });
}
