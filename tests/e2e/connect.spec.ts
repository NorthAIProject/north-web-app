import { expect, test } from '@playwright/test';
import { api, createUser, signIn } from './helpers';

// Connecting an AI assistant: the "Connect Muse" card in settings and the
// public /connect page. The message never holds a key; Muse asks for it through
// its own secure credential prompt.

const shots = process.env.SHOTS_DIR ?? 'test-results';

test('connections: the Muse card creates an other key without an inline-key prompt', async ({
	page,
	request
}) => {
	const user = await createUser(request);
	await signIn(page, user, '/app/settings/connections');

	// OAuth steps sit with the connector URL.
	await expect(page.getByText('Claude / ChatGPT (sign in)')).toBeVisible();
	await expect(page.getByText('Choose Add custom connector.')).toBeVisible();

	// What it is for, before how, and the public guide beside it.
	await expect(page.getByRole('heading', { name: 'What can it do?' })).toBeVisible();
	await expect(page.getByText('“How has my mood been this week?”')).toBeVisible();
	await expect(page.getByRole('link', { name: /Full guide/ })).toHaveAttribute('href', '/connect');

	const card = page.locator('#connect-muse');
	await expect(card.getByText('Connect Muse')).toBeVisible();
	const message = (await page.locator('#muse-message').textContent()) ?? '';
	expect(message).toContain('Create a custom connector named Rumosol.');
	expect(message).toContain('/mcp');
	expect(message).toContain('secure credential prompt');
	expect(message).not.toContain('nk_');
	await expect(
		card.getByText(
			"Paste your key only into your assistant's secure credential prompt, never into a chat."
		)
	).toBeVisible();
	await page.screenshot({ path: `${shots}/settings-connections-muse.png`, fullPage: true });

	await expect(page.locator('#name-muse')).toHaveValue('Muse');
	await page.getByRole('button', { name: 'Create a key for Muse' }).click();
	await expect(page.getByText('Muse is ready')).toBeVisible();
	const token = (await page.locator('#issued-token').textContent())?.trim() ?? '';
	expect(token.length).toBeGreaterThan(10);
	// The setup prompt carries the key inline, so the Muse flow leaves it out.
	await expect(page.locator('#issued-prompt')).toHaveCount(0);
	await expect(page.getByText('Now send Muse the message below.')).toBeVisible();

	const list = (await api(request, user, 'GET', '/settings/connections')).connections as {
		name: string;
		kind: string;
	}[];
	expect(list).toEqual([expect.objectContaining({ name: 'Muse', kind: 'other' })]);
});

test('/connect renders signed out and links to settings', async ({ page }) => {
	await page.goto('/connect');
	await expect(page).toHaveTitle('Connect your AI assistant · Rumosol');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Connect your AI assistant');
	await expect(page.locator('#connect-url')).toHaveText('https://kheprios.com/mcp');
	const message = (await page.locator('#connect-muse-message').textContent()) ?? '';
	expect(message).toContain(
		'Create a custom connector named Rumosol. It is a remote MCP server using streamable HTTP at https://kheprios.com/mcp.'
	);
	expect(message).not.toContain('nk_');
	await expect(page.locator('#connect-details')).toContainText('Authorization: Bearer <your key>');
	await expect(page.getByText('Sign in to Rumosol and approve. No key needed.')).toBeVisible();
	await expect(page.getByRole('link', { name: 'Open connection settings' })).toHaveAttribute(
		'href',
		'/app/settings/connections'
	);
});

test('the landing footer links to /connect', async ({ page }) => {
	await page.goto('/');
	await expect(page.locator('footer a[href="/connect"]')).toHaveText('Connect your AI assistant');
});
