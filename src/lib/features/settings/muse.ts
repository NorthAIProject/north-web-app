// What to send Muse, or any agent with a secure credential prompt, so it
// builds a connector to Rumosol itself.
//
// The server sends the same text as `museMessage` on GET /settings/connections
// (north-client internal/connections/setup.go museMessage). This copy exists
// for the public /connect page, which has no session to ask with, and for a
// web app deployed ahead of the server. Keep the two word for word.
import { productName } from '#lib/brand.js';

/**
 * The MCP endpoint on the production host, used by /connect and as the
 * fallback in museMessage. Settings shows the server's own.
 *
 * Its own literal, not built from brand.ts siteUrl: connectors people have
 * already set up point here, so moving the site must not move this URL. It
 * changes only when the Go server's MCP endpoint (north-client
 * connections.ConnectorURL) does.
 */
export const connectorUrl = 'https://kheprios.com/mcp';

/**
 * Never holds a key, real or placeholder: the agent asks for one through its
 * own credential prompt, which is the only place a key is safe to paste.
 * English in every locale, because the agent is its reader.
 */
export function museMessage(url: string = connectorUrl): string {
	return [
		`Create a custom connector named ${productName}. It is a remote MCP server using streamable HTTP at ${url}.`,
		'It needs the header "Authorization: Bearer <key>".',
		'Ask me for the key through your secure credential prompt, not in this chat.',
		'Then list its tools to check that it works.'
	].join(' ');
}

/** The settings page prefers the server's text and falls back to ours. */
export function museMessageFor(list: { connectorUrl: string; museMessage?: string }): string {
	return list.museMessage || museMessage(list.connectorUrl);
}
