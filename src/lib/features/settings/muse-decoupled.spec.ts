import { describe, expect, it, vi } from 'vitest';

// The site is due to move to another domain; a connector somebody already set
// up must keep working, so the advertised MCP URL may not follow siteUrl.
vi.mock('#lib/brand.js', async (importOriginal) => ({
	...(await importOriginal<typeof import('#lib/brand.js')>()),
	siteUrl: 'https://moved.example'
}));

describe('MCP connector URL', () => {
	it('stays on the MCP host when siteUrl changes', async () => {
		const { connectorUrl, museMessage } = await import('./muse');
		expect(connectorUrl).toBe('https://kheprios.com/mcp');
		expect(museMessage()).toContain('at https://kheprios.com/mcp.');
		expect(museMessage()).not.toContain('moved.example');
	});
});
