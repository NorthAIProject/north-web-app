import { describe, expect, it } from 'vitest';
import { connectorUrl, museMessage, museMessageFor } from './muse';

describe('Muse setup message', () => {
	it('names Rumosol, the URL and where the key goes', () => {
		const msg = museMessage('https://khepri.example.com/mcp');
		expect(msg).toContain('custom connector named Rumosol');
		expect(msg).toContain('https://khepri.example.com/mcp');
		expect(msg).toContain('"Authorization: Bearer <key>"');
		expect(msg).toContain('secure credential prompt');
	});

	it('never carries a key or the key prefix', () => {
		const msg = museMessage();
		expect(msg).not.toMatch(/nk_/);
		expect(msg).not.toContain('PASTE_YOUR_KEY');
		expect(msg).not.toContain('\n');
	});

	it('defaults to the production MCP endpoint, not /v1/mcp', () => {
		expect(connectorUrl).toBe('https://kheprios.com/mcp');
		expect(museMessage()).toContain('at https://kheprios.com/mcp.');
	});

	it("prefers the server's text and falls back to the same template", () => {
		expect(museMessageFor({ connectorUrl: 'https://a.test/mcp', museMessage: 'from server' })).toBe(
			'from server'
		);
		expect(museMessageFor({ connectorUrl: 'https://a.test/mcp' })).toBe(
			museMessage('https://a.test/mcp')
		);
	});

	it('matches the template the server sends word for word', () => {
		// north-client internal/settings/testdata/connections.golden.json begins with this.
		expect(museMessage('https://kheprios.com/mcp')).toMatch(
			/^Create a custom connector named Rumosol\. It is a remote MCP server using streamable HTTP at https:\/\/kheprios\.com\/mcp\. /
		);
	});
});
