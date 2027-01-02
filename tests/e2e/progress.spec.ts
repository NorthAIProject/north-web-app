import { deflateSync } from 'node:zlib';
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { api, createUser, signIn, type TestUser } from './helpers';
import { bodyFat, comparison } from './stubs/providers';

// The hub (/app/progress), a new check (/new), one check (/{id}) and the
// trends. Reading photos is switched by the API (PROGRESS_BODY_FAT_PHOTOS),
// so run this once with it off and once with it on: each half skips itself.

test.describe.configure({ timeout: 90_000 });

/** A small solid-colour PNG, built by hand so the test needs no fixture file. */
function png(w = 30, h = 40, rgb: [number, number, number] = [200, 100, 50]): Buffer {
	const crcTable = Array.from({ length: 256 }, (_, n) => {
		let c = n;
		for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
		return c >>> 0;
	});
	const crc = (buf: Buffer) => {
		let c = 0xffffffff;
		for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
		return (c ^ 0xffffffff) >>> 0;
	};
	const chunk = (type: string, data: Buffer) => {
		const len = Buffer.alloc(4);
		len.writeUInt32BE(data.length);
		const td = Buffer.concat([Buffer.from(type), data]);
		const sum = Buffer.alloc(4);
		sum.writeUInt32BE(crc(td));
		return Buffer.concat([len, td, sum]);
	};
	const ihdr = Buffer.alloc(13);
	ihdr.writeUInt32BE(w, 0);
	ihdr.writeUInt32BE(h, 4);
	ihdr.set([8, 2, 0, 0, 0], 8);
	const row = Buffer.concat([Buffer.from([0]), Buffer.from(Array.from({ length: w }, () => rgb).flat())]);
	const raw = Buffer.concat(Array.from({ length: h }, () => row));
	return Buffer.concat([
		Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
		chunk('IHDR', ihdr),
		chunk('IDAT', deflateSync(raw)),
		chunk('IEND', Buffer.alloc(0))
	]);
}

/** The unlock celebration would cover the page; these tests are not about it. */
async function markAwardsSeen(request: APIRequestContext, user: TestUser) {
	const unseen = await api(request, user, 'GET', '/awards/unseen');
	for (const a of unseen.awards ?? []) await api(request, user, 'POST', `/awards/${a.id}/seen`);
}

/** A check through the API, with a front photo when asked. */
async function apiCheck(request: APIRequestContext, user: TestUser, check: object, photo = false) {
	const multipart: Record<string, string | { name: string; mimeType: string; buffer: Buffer }> = {
		check: JSON.stringify(check)
	};
	if (photo) multipart.front = { name: 'front.png', mimeType: 'image/png', buffer: png() };
	const res = await request.post(`${process.env.NORTH_API_URL ?? 'http://localhost:8090/api/v1'}/progress/checks`, {
		headers: { authorization: `Bearer ${user.token}` },
		multipart
	});
	if (!res.ok()) throw new Error(`create check → ${res.status()} ${await res.text()}`);
}

async function open(page: Page, request: APIRequestContext, user: TestUser, path = '/app/progress') {
	await markAwardsSeen(request, user);
	await signIn(page, user, path);
	await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
}

/** Height, weight and a birth date on file, as the calculator records them. */
async function measured(request: APIRequestContext, user: TestUser, dateOfBirth = '1990-05-01') {
	await api(request, user, 'PUT', '/calculator/biometrics', { weightKg: 97, heightCm: 182, dateOfBirth, sex: 'male' });
}

const photo = (w = 600, h = 800) => ({ name: 'IMG_2041.png', mimeType: 'image/png', buffer: png(w, h) });

async function toPhotos(page: Page) {
	await page.getByTestId('progress-next').click();
	await expect(page.getByTestId('progress-photos')).toBeVisible();
}

test('a new account: what to do first, reminder off, no history, no comparison', async ({ page, request }) => {
	const user = await createUser(request);
	await open(page, request, user);
	await expect(page.getByRole('heading', { level: 1, name: 'Progress check' })).toBeVisible();
	await expect(page.getByTestId('progress-summary')).toContainText('Your first check');
	await expect(page.getByTestId('progress-view-latest')).toHaveCount(0);
	await expect(page.getByText('No reminder set.')).toBeVisible();
	await expect(page.locator('#cadence-off')).toBeChecked();
	await expect(page.getByTestId('progress-history')).toContainText('No checks yet');
	await expect(page.getByTestId('progress-compare')).toHaveCount(0);
	await page.getByTestId('progress-new').click();
	await expect(page.getByTestId('progress-numbers')).toBeVisible();
	// Nobody knows this person's age yet.
	await expect(page.getByTestId('age-gate')).toContainText('date of birth');
});

test('a save with nothing in it is refused with the reason', async ({ page, request }) => {
	const user = await createUser(request);
	await open(page, request, user, '/app/progress/new');
	await page.getByTestId('progress-save').click();
	await expect(page.getByText('Add a photo or at least one measurement.')).toBeVisible();
	await expect(page.locator('#m_waist')).toBeFocused();
	await expect(page).toHaveURL(/\/new$/);
});

test('tape only: the live line, then a range and never a single number', async ({ page, request }) => {
	const user = await createUser(request);
	await measured(request, user);
	await open(page, request, user, '/app/progress/new');
	// The equation starts from what is on file; the height and weight on file count until others are typed.
	await expect(page.locator('#m_height')).toHaveAttribute('placeholder', '182');
	await expect(page.locator('#m_height')).toHaveValue('');
	await expect(page.getByTestId('equation-male')).toHaveAttribute('data-state', 'on');
	await page.locator('#m_waist').fill('89');
	await page.locator('#m_neck').fill('39,5');
	const line = page.getByTestId('progress-live');
	await expect(line).toContainText('BMI 29.3');
	await expect(line).toContainText('Waist to height 0.49');
	await expect(line).toContainText('Tape about 14–21%');
	await page.locator('#m_weight').fill('97');
	await page.getByTestId('progress-save').click();

	await expect(page.getByTestId('progress-result')).toBeVisible();
	await expect(page.getByTestId('result-range')).toHaveText('14–21%');
	await expect(page.getByTestId('fat-confidence')).toHaveText('Tape only');
	await expect(page.getByTestId('result-tiles')).toContainText('Overweight*');
	await expect(page.getByTestId('result-tiles')).toContainText('Under 0.50');
	await expect(page.getByTestId('result-tiles')).toContainText('76.6–83.4 kg');
	// The slider opens on the middle of this person's own range.
	await expect(page.getByTestId('target-slider')).toContainText('Weight at 18% body fat');
	await page.getByRole('slider').press('ArrowLeft');
	await expect(page.getByTestId('target-slider')).toContainText('Weight at 17% body fat');
	await page.screenshot({ path: 'test-results/progress-tape.png', fullPage: true });

	await page.goto('/app/progress');
	await expect(page.getByTestId('summary-fat')).toHaveText('14–21%');
});

test("the women's equation asks for its own waist", async ({ page, request }) => {
	const user = await createUser(request);
	await measured(request, user);
	await open(page, request, user, '/app/progress/new');
	await page.getByTestId('equation-female').click();
	await page.locator('#m_height').fill('165');
	await page.locator('#m_weight').fill('64');
	await page.locator('#m_waist').fill('76');
	await page.locator('#m_hips').fill('96');
	await page.locator('#m_neck').fill('33');
	// The navel waist is not a stand-in for the narrow one.
	await expect(page.getByTestId('progress-live')).not.toContainText('Tape about');
	await page.locator('#m_waist_narrow').fill('70');
	await expect(page.getByTestId('progress-live')).toContainText('Tape about 21–29%');
	await page.getByTestId('progress-save').click();
	await expect(page.getByTestId('result-range')).toHaveText('21–29%');
});

test('pounds and inches in, the same check out', async ({ page, request }) => {
	const user = await createUser(request);
	await measured(request, user);
	const prefs = await api(request, user, 'GET', '/settings/preferences');
	await api(request, user, 'PUT', '/settings/preferences', { ...prefs, unitsSystem: 'imperial' });
	await open(page, request, user, '/app/progress/new');
	await expect(page.locator('#m_height')).toHaveAttribute('placeholder', '71.7');
	// A refusal is in the unit on screen.
	await page.locator('#m_waist').fill('5');
	await page.getByTestId('progress-save').click();
	await expect(page.getByText('Enter a number from 16 to 98.')).toBeVisible();
	await page.locator('#m_weight').fill('213.8');
	await page.locator('#m_waist').fill('35');
	await page.locator('#m_neck').fill('15.6');
	await page.getByTestId('progress-save').click();
	await expect(page.getByTestId('result-tiles')).toContainText('lb');
	const { checks } = await api(request, user, 'GET', '/progress/checks');
	expect(checks[0]).toMatchObject({ heightCm: 182, weightKg: 97, waistCm: 88.9, neckCm: 39.6, equationProfile: 'male' });
	await page.goto('/app/progress');
	await expect(page.getByTestId('progress-check').first()).toContainText('35 in');
});

test('under 18: the check saves, with no body fat and no BMI category', async ({ page, request }) => {
	const user = await createUser(request);
	const year = new Date().getFullYear() - 16;
	await measured(request, user, `${year}-01-01`);
	await open(page, request, user, '/app/progress/new');
	await expect(page.getByTestId('age-gate')).toContainText('18 and over');
	await page.locator('#m_waist').fill('80');
	await page.locator('#m_neck').fill('36');
	await expect(page.getByTestId('progress-live')).not.toContainText('Tape about');
	await page.getByTestId('progress-save').click();
	await expect(page.getByTestId('result-missing')).toContainText('18 and over');
	await expect(page.getByTestId('result-range')).toHaveCount(0);
	await expect(page.getByTestId('result-tiles')).not.toContainText('*');
});

test('history: chips, deltas, and the other measurements', async ({ page, request }) => {
	const user = await createUser(request);
	await apiCheck(request, user, { measuredOn: '2026-09-01', weightKg: 80.5, waistCm: 90 });
	await open(page, request, user, '/app/progress/new');
	await page.locator('#m_waist').fill('88.5');
	await page.getByTestId('more-measurements').click();
	await page.locator('#m_chest').fill('9');
	await page.locator('#m_chest').fill('');
	await expect(page.locator('#m_chest')).toBeVisible();
	await page.locator('#m_chest').fill('101');
	await page.getByTestId('progress-save').click();
	await expect(page.getByTestId('progress-result')).toContainText('−1.5');
	await page.goto('/app/progress');
	await expect(page.getByTestId('progress-check')).toHaveCount(2);
	const newest = page.getByTestId('progress-check').first();
	await expect(newest).toContainText('88.5 cm');
	await expect(newest).toContainText('101 cm');
	await expect(newest).toContainText('−1.5');
	await newest.getByTestId('progress-open').click();
	await expect(page.getByTestId('progress-result')).toBeVisible();
});

test('a pose without photos is not kept, and someone over the usual range starts where they are', async ({ page, request }) => {
	const user = await createUser(request);
	await measured(request, user);
	await open(page, request, user, '/app/progress/new');
	await page.locator('#m_weight').fill('130');
	await page.locator('#m_waist').fill('128');
	await page.locator('#m_neck').fill('42');
	await toPhotos(page);
	await page.getByText('Flexed', { exact: true }).click();
	await page.getByTestId('progress-save').click();
	await expect(page.getByTestId('result-range')).toBeVisible();
	const { checks } = await api(request, user, 'GET', '/progress/checks');
	expect(checks[0].poseState ?? '').toBe('');
	const { low, high } = checks[0].composition.bodyFat;
	expect(low).toBeGreaterThan(28);
	await expect(page.getByTestId('target-slider')).toContainText(`Weight at ${Math.round((low + high) / 2)}% body fat`);
});

test('reminder cadence saves and says when the next check is', async ({ page, request }) => {
	const user = await createUser(request);
	await open(page, request, user);
	await page.locator('#cadence-weekly').check();
	await page.getByTestId('progress-schedule').getByRole('button').click();
	await expect(page.getByText(/^Next check: /)).toBeVisible();
	await expect(page.locator('#cadence-weekly')).toBeChecked();
	const sched = await api(request, user, 'GET', '/progress/schedule');
	expect(sched.cadence).toBe('weekly');

	await page.locator('#cadence-off').check();
	await page.getByTestId('progress-schedule').getByRole('button').click();
	await expect(page.getByText('No reminder set.')).toBeVisible();
});

test('two checks with photos offer the comparison card', async ({ page, request }) => {
	const user = await createUser(request);
	await apiCheck(request, user, { measuredOn: '2026-09-01', weightKg: 82 }, true);
	await apiCheck(request, user, { weightKg: 80 }, true);
	await open(page, request, user);
	await expect(page.getByTestId('progress-compare')).toContainText(
		'You have two checks with photos. Compare them to see what changed.'
	);
	// The button shows only when some provider may read photos, as in Go.
	const assist = await api(request, user, 'GET', '/progress/assist');
	await expect(page.getByTestId('progress-compare-button')).toHaveCount(assist.available ? 1 : 0);
	await expect(page.getByTestId('progress-check')).toHaveCount(2);
	await expect(page.getByTestId('progress-check').first()).toContainText('−2');
});

test('delete asks first, then removes the check, from the list and from its page', async ({ page, request }) => {
	const user = await createUser(request);
	await apiCheck(request, user, { weightKg: 79 });
	await apiCheck(request, user, { measuredOn: '2026-09-01', weightKg: 81 });
	await open(page, request, user);
	await expect(page.getByTestId('progress-check')).toHaveCount(2);

	await page.getByRole('button', { name: 'Delete' }).first().click();
	const dialog = page.getByRole('dialog');
	await expect(dialog).toContainText('Delete this check?');
	await dialog.getByRole('button', { name: 'Cancel' }).click();
	await expect(page.getByTestId('progress-check')).toHaveCount(2);
	await page.getByRole('button', { name: 'Delete' }).first().click();
	await dialog.getByRole('button', { name: 'Delete' }).click();
	await expect(page.getByTestId('progress-check')).toHaveCount(1);

	await page.getByTestId('progress-open').click();
	await expect(page.getByTestId('progress-result')).toBeVisible();
	const gone = page.url();
	await page.getByRole('button', { name: 'Delete' }).click();
	await dialog.getByRole('button', { name: 'Delete' }).click();
	await expect(page.getByTestId('progress-history')).toContainText('No checks yet');
	expect((await page.goto(gone))?.status()).toBe(404);
});

test('delete all photos: the photos go, the numbers stay', async ({ page, request }) => {
	const user = await createUser(request);
	await apiCheck(request, user, { weightKg: 79 }, true);
	await open(page, request, user);
	const check = page.getByTestId('progress-check');
	await expect(check.locator('a[href^="/app/media/"]')).toHaveCount(1);
	await page.getByRole('button', { name: 'Delete all photos' }).click();
	await page.getByRole('dialog').getByRole('button', { name: 'Delete all photos' }).click();
	await expect(check.locator('a[href^="/app/media/"]')).toHaveCount(0);
	await expect(check).toContainText('79 kg');
	await expect(page.getByRole('dialog')).toHaveCount(0);
	// Still offered: photos on checks older than this list would not show here.
	await expect(page.getByRole('button', { name: 'Delete all photos' })).toBeVisible();
});

test('trends: a band, a scan as its own point, and a table of both', async ({ page, request }) => {
	const user = await createUser(request);
	await measured(request, user);
	const tape = { heightCm: 182, equationProfile: 'male', neckCm: 39.5 };
	for (const [measuredOn, weightKg, waistCm] of [['2026-09-01', 101, 95], ['2026-10-01', 99, 92], ['2026-11-02', 97, 89]] as const) {
		await apiCheck(request, user, { ...tape, measuredOn, weightKg, waistCm });
	}
	await open(page, request, user, '/app/progress/trends');
	await expect(page.getByTestId('progress-trend').locator('path')).toHaveCount(2);

	await page.locator('#scanned_on').fill('2026-10-20');
	await page.locator('#body_fat_pct').fill('abc');
	await page.getByTestId('scan-add').click();
	await expect(page.getByText('Enter a number.')).toBeVisible();
	await page.locator('#body_fat_pct').fill('19,2');
	await page.getByTestId('scan-add').click();
	await expect(page.getByTestId('progress-scan')).toContainText('19.2%');
	await expect(page.getByTestId('trend-scan')).toHaveCount(1);

	await page.getByText('Show as a table').click();
	await expect(page.getByTestId('trend-table').locator('tbody tr')).toHaveCount(4);
	await expect(page.getByTestId('trend-table')).toContainText('14–21%');
	await page.getByTestId('progress-trend').scrollIntoViewIfNeeded();
	await page.screenshot({ path: 'test-results/progress-trends.png', fullPage: true });

	await page.getByTestId('metric-waist').click();
	await expect(page.getByTestId('trend-table')).toContainText('89 cm');
	await expect(page.getByTestId('trend-scan')).toHaveCount(0);

	await page.getByTestId('progress-scan').getByRole('button', { name: 'Delete' }).click();
	await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
	await expect(page.getByTestId('progress-scan')).toHaveCount(0);
});

// --- Photos ------------------------------------------------------------------

type Sent = { path: string; pose: string; filename: string; type: string; b64: string };

/** Notes every photo the page posts. Chromium does not show a test the bytes of an uploaded file. */
async function recordPhotos(page: Page) {
	await page.addInitScript(() => {
		const sent: Sent[] = [];
		Object.assign(window, { sentPhotos: sent });
		const real = window.fetch;
		window.fetch = async (input, init) => {
			const request = new Request(input, init);
			if (request.method === 'POST' && request.headers.get('content-type')?.startsWith('multipart/')) {
				for (const [pose, value] of await request.clone().formData()) {
					if (!(value instanceof File)) continue;
					const bytes = new Uint8Array(await value.arrayBuffer());
					let binary = '';
					for (const byte of bytes) binary += String.fromCharCode(byte);
					sent.push({ path: new URL(request.url).pathname, pose, filename: value.name, type: value.type, b64: btoa(binary) });
				}
			}
			return real(request);
		};
	});
}

/** The photos posted so far to paths ending this way. Read before the page is loaded afresh. */
async function sentTo(page: Page, ending: string): Promise<Sent[]> {
	const all = await page.evaluate(() => (window as unknown as { sentPhotos: Sent[] }).sentPhotos);
	return all.filter((p) => p.path.endsWith(ending));
}

/** A photo whose head area is fine black and white stripes, so a face left unhidden shows. */
async function stripedPhoto(page: Page) {
	const b64 = await page.evaluate(() => {
		const c = document.createElement('canvas');
		c.width = 1500;
		c.height = 2000;
		const ctx = c.getContext('2d')!;
		ctx.fillStyle = '#c00';
		ctx.fillRect(0, 0, c.width, c.height);
		for (let x = 0; x < c.width; x += 10) {
			ctx.fillStyle = (x / 10) % 2 ? '#fff' : '#000';
			ctx.fillRect(x, 0, 10, 400);
		}
		return c.toDataURL('image/png').split(',')[1];
	});
	return { name: 'IMG_2041.png', mimeType: 'image/png', buffer: Buffer.from(b64, 'base64') };
}

/** Counts sharp steps in brightness along one row of a JPEG, between two places across it. */
async function stripes(page: Page, b64: string, y: number, from: number, to: number) {
	return page.evaluate(
		async (at) => {
			const image = await createImageBitmap(await (await fetch(`data:image/jpeg;base64,${at.b64}`)).blob());
			const c = new OffscreenCanvas(image.width, image.height);
			const ctx = c.getContext('2d')!;
			ctx.drawImage(image, 0, 0);
			const x = Math.round(at.from * image.width);
			const row = ctx.getImageData(x, Math.round(at.y * image.height), Math.round(at.to * image.width) - x, 1).data;
			let steps = 0;
			for (let i = 4; i < row.length; i += 4) if (Math.abs(row[i + 1] - row[i - 3]) > 60) steps++;
			return { steps, longest: Math.max(image.width, image.height) };
		},
		{ b64, y, from, to }
	);
}

async function readingOff(request: APIRequestContext, user: TestUser) {
	const assist = await api(request, user, 'GET', '/progress/assist');
	test.skip(!!assist.bodyFat, 'photo reading is on in this API');
}

test('photo reading off: photos are kept for comparing, faces hidden', async ({ page, request }) => {
	const user = await createUser(request);
	await measured(request, user);
	await readingOff(request, user);
	await recordPhotos(page);
	await open(page, request, user, '/app/progress/new');
	await toPhotos(page);
	await expect(page.getByTestId('progress-kept-note')).toContainText('kept privately');
	await expect(page.getByTestId('progress-read')).toHaveCount(0);
	await expect(page.locator('#keep-photos')).toHaveCount(0);

	await page.locator('#photo-front').setInputFiles(await stripedPhoto(page));
	await expect(page.getByTestId('pose-front').locator('canvas')).toBeVisible();
	await page.getByTestId('progress-save').click();
	await expect(page.getByTestId('result-photos').locator('img')).toHaveCount(1);
	const sent = await sentTo(page, '/progress/checks');
	expect(sent.map((p) => [p.pose, p.filename, p.type])).toEqual([['front', 'front.jpg', 'image/jpeg']]);
	const hidden = await stripes(page, sent[0].b64, 0.1, 0.38, 0.62);
	expect(hidden.longest).toBe(1600);
	expect(hidden.steps).toBeLessThanOrEqual(6);
	// Outside the box the photo is untouched.
	expect((await stripes(page, sent[0].b64, 0.1, 0.65, 0.95)).steps).toBeGreaterThan(25);

	// It is now the one to match next time.
	await page.goto('/app/progress/new');
	await toPhotos(page);
	await expect(page.getByTestId('pose-front').locator('figure img')).toHaveAttribute('src', /\/app\/media\//);
});

test('a swipe that starts on the face box scrolls, and only a hold moves it', async ({ page, request }) => {
	const user = await createUser(request);
	await page.setViewportSize({ width: 390, height: 700 });
	await open(page, request, user, '/app/progress/new');
	await toPhotos(page);
	await page.locator('#photo-front').setInputFiles(photo());
	const box = page.getByTestId('face-box');
	await box.scrollIntoViewIfNeeded();
	const cdp = await page.context().newCDPSession(page);
	await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
	const style = () => box.evaluate((el) => [el.style.left, el.style.top].join(' '));
	const scrolled = () => page.evaluate(() => window.scrollY);
	async function finger(holdMs: number, dy: number) {
		const at = (await box.boundingBox())!;
		const x = at.x + at.width / 2;
		const y = at.y + at.height / 2;
		await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
		await page.waitForTimeout(holdMs);
		for (let i = 1; i <= 8; i++) {
			await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y + (dy * i) / 8 }] });
			await page.waitForTimeout(16);
		}
		await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
		await page.waitForTimeout(300);
	}

	// A phone that is asked to capture never offers the photos it has.
	await expect(page.locator('#photo-front')).not.toHaveAttribute('capture');

	const place = await style();
	const top = await scrolled();
	await finger(0, -90);
	expect(await style()).toBe(place);
	expect(await scrolled()).toBeGreaterThan(top + 30);

	await box.scrollIntoViewIfNeeded();
	const still = await scrolled();
	// Past the browser's own long press, which would otherwise open a menu.
	await finger(800, 60);
	expect(await style()).not.toBe(place);
	expect(await scrolled()).toBe(still);

	// And without holding anything.
	const held = (await box.boundingBox())!;
	await page.getByRole('button', { name: 'Move box right' }).click();
	expect((await box.boundingBox())!.x).toBeGreaterThan(held.x);
	await page.getByRole('button', { name: 'Move box up' }).click();
	expect((await box.boundingBox())!.y).toBeLessThan(held.y);
});

test('the face box moves by mouse, by keyboard and in size', async ({ page, request }) => {
	const user = await createUser(request);
	await open(page, request, user, '/app/progress/new');
	await toPhotos(page);
	await page.locator('#photo-front').setInputFiles(photo());
	const box = page.getByTestId('face-box');
	const before = (await box.boundingBox())!;
	await page.mouse.move(before.x + before.width / 2, before.y + before.height / 2);
	await page.mouse.down();
	await page.mouse.move(before.x + before.width / 2 - 20, before.y + before.height / 2 + 60, { steps: 4 });
	await page.mouse.up();
	const dragged = (await box.boundingBox())!;
	expect(dragged.y - before.y).toBeCloseTo(60, 0);
	expect(dragged.x - before.x).toBeCloseTo(-20, 0);
	await box.press('ArrowDown');
	expect((await box.boundingBox())!.y).toBeGreaterThan(dragged.y);
	await page.getByRole('button', { name: 'Bigger box' }).click();
	expect((await box.boundingBox())!.width).toBeGreaterThan(dragged.width);

	// On a photo lying on its side the box is as narrow as its height needs.
	await page.locator('#photo-front').setInputFiles(photo(800, 600));
	await expect.poll(async () => (await box.boundingBox())!.width / (await page.getByTestId('pose-front').locator('canvas').boundingBox())!.width).toBeLessThan(0.18);

	// A back photo has a box too, for a head turned to a mirror; the switch turns them all off.
	await page.locator('#photo-back').setInputFiles(photo());
	await expect(page.getByTestId('pose-back').locator('canvas')).toBeVisible();
	await expect(box).toHaveCount(2);
	await page.locator('#hide-face').click();
	await expect(box).toHaveCount(0);

	await page.locator('#photo-side').setInputFiles({ name: 'x.heic', mimeType: 'image/heic', buffer: Buffer.from('nope') });
	await expect(page.getByTestId('pose-side').getByRole('alert')).toContainText("can't open that photo");
});

// --- Reading photos: needs PROGRESS_BODY_FAT_PHOTOS and the provider stub ----

async function readingOn(page: Page, request: APIRequestContext, weight: number) {
	const user = await createUser(request);
	await measured(request, user);
	const assist = await api(request, user, 'GET', '/progress/assist');
	test.skip(!assist.bodyFat, 'photo reading is off in this API (PROGRESS_BODY_FAT_PHOTOS=true and the provider stub)');
	await recordPhotos(page);
	await open(page, request, user, '/app/progress/new');
	await page.locator('#m_weight').fill(String(weight));
	await page.locator('#m_waist').fill('89');
	await page.locator('#m_neck').fill('39.5');
	await toPhotos(page);
	await expect(page.getByTestId('progress-read')).toBeDisabled();
	await page.locator('#photo-front').setInputFiles(await stripedPhoto(page));
	await page.locator('#photo-side').setInputFiles(photo());
	await expect(page.getByTestId('pose-side').locator('canvas')).toBeVisible();
	return user;
}

test('photos agree with the tape: a hybrid range, and no photo is kept', async ({ page, request }) => {
	const user = await readingOn(page, request, 97);
	await expect(page.getByTestId('progress-consent')).toContainText('normally deletes them within 30 days');
	await page.screenshot({ path: 'test-results/progress-photos.png', fullPage: true });
	await page.getByTestId('progress-read').click();
	await expect(page.getByTestId('result-range')).toHaveText('18–21%');
	const sent = await sentTo(page, '/body-fat');
	expect(sent.map((p) => p.pose)).toEqual(['front', 'side']);
	const hidden = await stripes(page, sent[0].b64, 0.1, 0.38, 0.62);
	expect(hidden.longest).toBe(1024);
	expect(hidden.steps).toBeLessThanOrEqual(6);

	await expect(page.getByTestId('fat-confidence')).toHaveText('Moderate to high confidence');
	await expect(page.getByTestId('result-fat')).toContainText('The photos and the tape agree.');
	await page.getByText('What the photos showed').click();
	await expect(page.getByTestId('result-cues')).toContainText(bodyFat.cue);
	await expect(page.getByTestId('result-photos')).toHaveCount(0);
	const { checks } = await api(request, user, 'GET', '/progress/checks');
	expect(checks).toHaveLength(1);
	expect(checks[0].photos).toEqual([]);
	await page.screenshot({ path: 'test-results/progress-hybrid.png', fullPage: true });
});

test('photos kept only when asked', async ({ page, request }) => {
	const user = await readingOn(page, request, 97);
	await page.locator('#keep-photos').click();
	await page.getByTestId('progress-read').click();
	await expect(page.getByTestId('result-range')).toHaveText('18–21%');
	await expect(page.getByTestId('result-photos').locator('img')).toHaveCount(2);
	const { checks } = await api(request, user, 'GET', '/progress/checks');
	expect(checks[0].photos).toHaveLength(2);

	// A tape-only check the same day is another method, so the trend does not join the two.
	await apiCheck(request, user, { weightKg: 97, waistCm: 89, neckCm: 39.5, heightCm: 182, equationProfile: 'male' });
	await page.goto('/app/progress/trends');
	await expect(page.getByTestId('trend-break')).toHaveCount(1);
	await expect(page.getByText('Worked out differently from here')).toBeVisible();
});

test('photos and tape disagree: both are named and the range holds both', async ({ page, request }) => {
	await readingOn(page, request, bodyFat.differsWeight);
	await page.getByTestId('progress-read').click();
	await expect(page.getByTestId('result-conflict')).toContainText('The tape suggests 18% and the photos suggest 27–30%');
	await expect(page.getByTestId('result-range')).toHaveText('18–30%');
	await expect(page.getByTestId('fat-confidence')).toHaveText('Low confidence');
	await page.screenshot({ path: 'test-results/progress-conflict.png', fullPage: true });
});

test('photos refused: why, what to do, nothing saved, and the tape still works', async ({ page, request }) => {
	const user = await readingOn(page, request, bodyFat.rejectWeight);
	await page.getByTestId('progress-read').click();
	const refused = page.getByTestId('photo-rejected');
	await expect(refused).toContainText('Loose clothing hides your outline.');
	await expect(refused).toContainText(bodyFat.tip);
	await page.screenshot({ path: 'test-results/progress-rejected.png', fullPage: true });
	expect((await api(request, user, 'GET', '/progress/checks')).checks).toHaveLength(0);

	// One set of ways on, not two.
	await expect(page.getByTestId('progress-read')).toHaveCount(0);
	await refused.getByRole('button', { name: 'Retake photos' }).click();
	await expect(refused).toHaveCount(0);
	await expect(page.getByTestId('pose-front').locator('canvas')).toHaveCount(0);
	await page.locator('#photo-front').setInputFiles(photo());
	await page.getByTestId('progress-read').click();
	await page.getByTestId('use-tape-only').click();
	await expect(page.getByTestId('fat-confidence')).toHaveText('Tape only');
});

test('a reading that fails says what still works', async ({ page, request }) => {
	await readingOn(page, request, bodyFat.failWeight);
	await page.getByTestId('progress-read').click();
	await expect(page.getByTestId('progress-errors')).toContainText("couldn't be read right now");
	await page.getByTestId('progress-save').click();
	await expect(page.getByTestId('fat-confidence')).toHaveText('Tape only');
});

test('a save that fails does not read the photos twice', async ({ page, request }) => {
	await readingOn(page, request, 97);
	let reads = 0;
	page.on('request', (r) => {
		if (r.url().endsWith('/body-fat')) reads++;
	});
	let fail = true;
	await page.route('**/api/progress/checks', (route) => {
		if (!fail) return route.continue();
		fail = false;
		return route.fulfill({ status: 503, json: { error: { message: 'down' } } });
	});
	await page.getByTestId('progress-read').click();
	await expect(page.getByTestId('progress-errors')).toBeVisible();
	await page.getByTestId('progress-read').click();
	await expect(page.getByTestId('result-range')).toHaveText('18–21%');
	expect(reads).toBe(1);
});

test('a check for another day is not paid for', async ({ page, request }) => {
	await readingOn(page, request, 97);
	await page.getByRole('button', { name: 'Back to numbers' }).click();
	await page.locator('#measured_on').fill('2026-09-01');
	await toPhotos(page);
	// The chosen photos are still there after going back.
	await expect(page.getByTestId('pose-front').locator('canvas')).toBeVisible();
	await page.getByTestId('progress-read').click();
	await expect(page.getByText('Photos can only be estimated for today.')).toBeVisible();
	await expect(page.locator('#measured_on')).toBeFocused();
});

test('AI data sharing off: photos can be kept but are not read', async ({ page, request }) => {
	const user = await createUser(request);
	await measured(request, user);
	const assist = await api(request, user, 'GET', '/progress/assist');
	test.skip(!assist.bodyFat, 'photo reading is off in this API');
	await api(request, user, 'PUT', '/ai-consent', { decision: 'declined' });
	await open(page, request, user, '/app/progress/new');
	await toPhotos(page);
	await expect(page.getByTestId('progress-consent-needed')).toContainText('you turned off AI data sharing');
	await expect(page.getByTestId('progress-read')).toHaveCount(0);
});

test('compare first and latest shows the saved observation', async ({ page, request }) => {
	const user = await createUser(request);
	const assist = await api(request, user, 'GET', '/progress/assist');
	test.skip(!assist.available, 'no provider may read photos in this API (start it with the provider stub)');
	await apiCheck(request, user, { measuredOn: '2026-09-01', weightKg: 82 }, true);
	await apiCheck(request, user, { weightKg: 80 }, true);
	await open(page, request, user);
	await page.getByTestId('progress-compare-button').click();
	const card = page.getByTestId('progress-compare');
	await expect(card).toContainText('First and latest, compared');
	await expect(card).toContainText(comparison.summary);
	await expect(card).toContainText('Observation from photos, not a measurement');
	// Saved: it is still there after a reload.
	await page.reload();
	await expect(page.getByTestId('progress-compare')).toContainText(comparison.summary);
});
