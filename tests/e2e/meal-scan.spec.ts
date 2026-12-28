import { deflateSync } from 'node:zlib';
import { expect, test, type APIRequestContext } from '@playwright/test';
import { api, createUser, signIn, type TestUser } from './helpers';

// Go: internal/mealscan and the log_meal_estimate card. Needs the API's vision
// client on the provider stub (stubs/providers.ts), which reads every photo as
// the same salmon bowl: 287 + 228.5 + 72 kcal.

test.describe.configure({ timeout: 90_000 });

const loggedToday = async (request: APIRequestContext, user: TestUser): Promise<number> =>
	(await api(request, user, 'GET', '/nutrition/log')).totals.calories;

function pngChunk(type: string, data: Buffer): Buffer {
	const body = Buffer.concat([Buffer.from(type), data]);
	let c = 0xffffffff;
	for (const b of body) {
		c ^= b;
		for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
	}
	const [size, sum] = [Buffer.alloc(4), Buffer.alloc(4)];
	size.writeUInt32BE(data.length);
	sum.writeUInt32BE((c ^ 0xffffffff) >>> 0);
	return Buffer.concat([size, body, sum]);
}

/** One grey pixel. */
const photo = {
	name: 'plate.png',
	mimeType: 'image/png',
	buffer: Buffer.concat([
		Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
		pngChunk('IHDR', Buffer.from([0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0])),
		pngChunk('IDAT', deflateSync(Buffer.from([0, 128, 128, 128]))),
		pngChunk('IEND', Buffer.alloc(0))
	])
};

test('a scanned plate is corrected, added once, and taken back out @mobile', async ({ page, request }) => {
	const user = await createUser(request);
	const assist = await api(request, user, 'GET', '/progress/assist');
	test.skip(!assist.available, 'no provider may read photos in this API (start it with the provider stub)');
	await signIn(page, user);
	await page.goto('/app/nutrition/log');
	// Hydrated, as signIn waits for it.
	await page.waitForLoadState('networkidle');

	await expect(page.getByTestId('meal-scan-consent')).toContainText(assist.providerLabel);
	await page.getByTestId('meal-scan-photo').setInputFiles(photo);
	const plate = page.getByTestId('meal-scan-plate');
	await expect(plate).toContainText('about 588 kcal');
	expect(await loggedToday(request, user)).toBe(0);

	const add = page.getByRole('button', { name: 'Add to today' });
	const salmon = page.getByRole('spinbutton', { name: 'Grams of Salmon' });
	await salmon.fill('');
	await expect(add).toBeDisabled();
	await salmon.fill('70');
	await page.getByRole('button', { name: 'Remove Oil, added' }).click();
	await expect(plate).toContainText('about 372 kcal');
	await add.click();

	await expect(plate).toBeHidden();
	await expect(page.getByText('Salmon bowl')).toBeVisible();
	expect(await loggedToday(request, user)).toBeCloseTo(143.5 + 228.5, 1);

	await page.getByRole('button', { name: 'Remove', exact: true }).click();
	await expect(page.getByText('Salmon bowl')).toBeHidden();
	expect(await loggedToday(request, user)).toBe(0);
});

test('a plate in the chat is corrected by typing, then added', async ({ page, request }) => {
	test.skip(!process.env.E2E_STUB_CHAT, 'the chat must run on the provider stub (ANTHROPIC_FIRST=true)');
	const user = await createUser(request);
	await signIn(page, user);
	const conversation = await api(request, user, 'POST', '/conversations', {});
	await page.goto(`/app/chat/${conversation.id}`);
	// Hydrated, as signIn waits for it.
	await page.waitForLoadState('networkidle');

	const composer = page.locator('#message');
	const card = page.getByTestId('meal-card');
	await composer.fill('What is on this plate?');
	await composer.press('Enter');
	await expect(card).toContainText('about 588 kcal');
	const first = await card.locator('input[name=messageId]').first().inputValue();

	await composer.fill('The plate had more rice');
	await composer.press('Enter');
	await expect(card.locator('input[name=messageId]').first()).not.toHaveValue(first);
	expect(await loggedToday(request, user)).toBe(0);

	await card.getByRole('button', { name: 'Add to today' }).click();
	await expect(page.getByText('Added to today: Salmon bowl')).toBeVisible();
	await expect(card).toBeHidden();
	expect(await loggedToday(request, user)).toBeCloseTo(587.5, 1);
});
