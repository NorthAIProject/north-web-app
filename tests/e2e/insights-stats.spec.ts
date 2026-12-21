import { expect, test, type APIRequestContext } from '@playwright/test';
import { api, createUser, signIn, type TestUser } from './helpers';

// Training stats: /app/insights/strength (GET /training-stats/strength and
// its rep records) and the weight trend on /app/insights/body (GET
// /training-stats/body). Like the other insights specs, each test arranges
// its own data through /api/v1 on the live stack.

test.describe.configure({ timeout: 120_000 });

const day = 24 * 3600 * 1000;
const ago = (days: number, hour = 7) => {
	// Today: a minute ago, so the set is never in the future.
	if (days === 0) return new Date(Date.now() - 60_000).toISOString();
	const d = new Date(Date.now() - days * day);
	d.setUTCHours(hour, 0, 0, 0);
	return d.toISOString();
};

/** A typed-in lift: no catalog slug, so its key is its name in lower case, spaces and all. */
const TYPED = 'Zercher Hold Etwo';
const TYPED_KEY = 'zercher hold etwo';
/** "Barbell Squat" matches the catalog, so its key is the catalog slug. */
const SQUAT_KEY = 'barbell-full-squat';

async function logSet(
	request: APIRequestContext,
	user: TestUser,
	exerciseName: string,
	weightKg: number,
	daysAgo: number
) {
	await api(request, user, 'POST', '/lifts/sets', {
		exerciseName,
		setNumber: 0,
		weightKg,
		reps: 5,
		rir: 2,
		performedAt: ago(daysAgo)
	});
}

/**
 * Eight squat sessions over six weeks, each heavier: enough for a state, every
 * one a record. The last is today, so a plan written today falls on the line;
 * the one before is eight days back, so the last week holds a single day.
 */
async function seedSquat(request: APIRequestContext, user: TestUser) {
	const days = [38, 33, 28, 23, 18, 13, 8, 0];
	for (const [i, d] of days.entries())
		await logSet(request, user, 'Barbell Squat', 100 + i * 2.5, d);
}

/** A plan imported today: a revision dated today. */
async function seedPlan(request: APIRequestContext, user: TestUser) {
	await api(request, user, 'POST', '/training/import', {
		name: 'Stats plan',
		unparsed: [],
		days: [
			{
				label: 'Lower',
				weekday: 'Monday',
				exercises: [{ name: 'Barbell Squat', sets: 3, reps: '5', load: '', notes: '', flags: [] }]
			}
		]
	});
}

/** Two sessions of a lift: too few for a state. */
async function seedTyped(request: APIRequestContext, user: TestUser) {
	await logSet(request, user, TYPED, 40, 6);
	await logSet(request, user, TYPED, 42.5, 2);
}

/** Morning weights: one a day for `days` days, drifting down. */
async function seedWeights(request: APIRequestContext, user: TestUser, days: number) {
	const readings = [];
	for (let n = days; n >= 1; n--) {
		readings.push({ metric: 'body_mass', value: 80 + n * 0.05, unit: 'kg', startedAt: ago(n, 6) });
	}
	await api(request, user, 'POST', '/health/samples', { readings, workouts: [] });
}

/** The unlock celebration would cover the page; these tests are not about it. */
async function settle(request: APIRequestContext, user: TestUser) {
	const unseen = (await api(request, user, 'GET', '/awards/unseen')) as {
		awards?: { id: string }[];
	};
	for (const a of unseen.awards ?? []) await api(request, user, 'POST', `/awards/${a.id}/seen`);
}

test.describe('training stats, with history', () => {
	test.describe.configure({ mode: 'serial' });
	let user: TestUser;

	test.beforeAll(async ({ request }) => {
		test.setTimeout(120_000);
		user = await createUser(request);
		await seedSquat(request, user);
		await seedTyped(request, user);
		await seedPlan(request, user);
		await seedWeights(request, user, 21);
		await settle(request, user);
	});

	test('each lift reads ready or says what it needs, and rep records load on demand', async ({
		page
	}) => {
		await signIn(page, user, '/app/insights/strength');
		await expect(page.getByRole('heading', { level: 1, name: 'Training stats' })).toBeVisible();
		await expect(page.getByRole('link', { name: 'Training stats' })).toHaveAttribute(
			'aria-current',
			'page'
		);
		// The default window is quarter, and the tabs say so.
		await expect(page.getByRole('radio', { name: 'Last 90 days' })).toHaveAttribute(
			'aria-checked',
			'true'
		);
		await expect(page.getByRole('radio', { name: 'Today' })).toHaveCount(0);

		const squat = page.locator(`[data-testid="stats-lift"][data-lift="${SQUAT_KEY}"]`);
		await expect(squat).toHaveAttribute('data-state', 'ready');
		await expect(squat.getByTestId('stats-lift-status')).toHaveAttribute(
			'data-status',
			/^(progressing|holding|plateau|sliding)$/
		);
		await expect(squat.getByTestId('stats-lift-latest')).toHaveText(/ kg$/);
		await expect(squat.getByTestId('stats-lift-since')).toHaveText('Record set last session');
		await expect(squat.getByTestId('stats-lift-read')).not.toBeEmpty();
		// The chart carries a text summary and a hidden table of every point,
		// with the record days as a column of their own.
		await expect(
			squat.getByRole('img', { name: /Barbell Squat, estimated one-rep max by training day/ })
		).toBeVisible();
		const table = squat.locator('.sr-only table');
		await expect(table.getByRole('columnheader', { name: 'Record (kg)' })).toHaveCount(1);
		await expect(table.locator('tbody tr')).toHaveCount(8);
		// The plan written today is listed once, ticked on the line, and named in the summary.
		await expect(page.getByTestId('stats-revisions')).toContainText('Stats plan');
		await expect(squat.locator('[data-chart-rule]')).toHaveCount(1);
		await expect(squat.getByRole('img', { name: /Plan changes: .*Stats plan/ })).toBeVisible();
		await expect(squat.getByTestId('stats-lift-horizon')).toHaveAttribute(
			'href',
			`/app/horizon/lifts/${SQUAT_KEY}`
		);

		// Rep records are read only when asked for.
		const records = squat.getByTestId('stats-rep-records');
		const read = page.waitForRequest((r) =>
			r.url().includes(`/training-stats/strength/${SQUAT_KEY}/rep-records`)
		);
		await records.locator('summary').click();
		await read;
		const recordTable = records.getByRole('table', {
			name: /heaviest weight done for each rep count/i
		});
		await expect(recordTable.getByRole('row')).toHaveCount(2);
		// Header plus 5 reps: the heaviest five, 117.5 kg.
		await expect(recordTable.getByRole('row').nth(1)).toContainText('117.5');

		// Too few sessions: the needs, no chart, and the key's space survives the links.
		const typed = page.locator(`[data-testid="stats-lift"][data-lift="${TYPED_KEY}"]`);
		await expect(typed).toHaveAttribute('data-state', 'needs_data');
		await expect(typed.getByTestId('stats-lift-needs')).toContainText(`of 6 ${TYPED} sessions`);
		await expect(typed.getByRole('img')).toHaveCount(0);
		await expect(typed.getByTestId('stats-lift-horizon')).toHaveAttribute(
			'href',
			'/app/horizon/lifts/zercher%20hold%20etwo'
		);
		await typed.getByTestId('stats-rep-records').locator('summary').click();
		// Both sessions were fives: one row, the heavier one.
		await expect(typed.getByTestId('stats-rep-records').getByRole('row')).toHaveCount(2);
		await expect(typed.getByTestId('stats-rep-records').getByRole('row').nth(1)).toContainText(
			'42.5'
		);
		await page.screenshot({ path: test.info().outputPath('stats-strength.png'), fullPage: true });

		// A window with fewer than two training days draws no line, even for a ready lift.
		await page.getByRole('radio', { name: 'Last 7 days' }).click();
		await expect(page).toHaveURL(/range=week/);
		await expect(squat.getByTestId('stats-lift-thin')).toBeVisible();
		await expect(squat.getByRole('img')).toHaveCount(0);
	});

	test('Horizon and the training page link to the stats, and back', async ({ page }) => {
		await signIn(page, user, `/app/horizon/lifts/${SQUAT_KEY}`);
		await page.getByTestId('horizon-lift-stats').click();
		await expect(page).toHaveURL(
			new RegExp(`/app/insights/strength\\?lift=${SQUAT_KEY}#lift-${SQUAT_KEY}$`)
		);
		// Arriving for one lift opens its rep records.
		const squat = page.locator(`[data-testid="stats-lift"][data-lift="${SQUAT_KEY}"]`);
		await expect(squat.getByTestId('stats-rep-records')).toHaveAttribute('open', '');
		await expect(squat.getByTestId('stats-rep-records').getByRole('table')).toBeVisible();
		await squat.getByTestId('stats-lift-horizon').click();
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('Barbell Squat');

		await page.goto('/app/insights/training');
		await page.getByTestId('lifting-stats-link').click();
		await expect(page).toHaveURL(/\/app\/insights\/strength$/);
	});

	test('the body section draws the weight trend with its weekly rate', async ({ page }) => {
		await signIn(page, user, '/app/insights/body?range=month');
		const panel = page.getByTestId('insights-body-trend');
		await expect(panel.getByRole('heading', { name: 'Weight trend' })).toBeVisible();
		await expect(panel.getByTestId('body-trend-latest')).toHaveText(/^\d+\.\d kg$/);
		await expect(panel.getByTestId('body-trend-rate')).toHaveText(/^(−|\+)?\d\.\d\d kg a week$/);
		await expect(panel.getByTestId('body-trend-read')).toContainText('Trend weight is');
		await expect(
			panel.getByRole('img', { name: /Body weight: daily weigh-ins and trend/ })
		).toBeVisible();
		await expect(
			panel.locator('.sr-only table').getByRole('columnheader', { name: 'Weigh-in (kg)' })
		).toHaveCount(1);
		// No progress check yet: the girths say so.
		await expect(panel.getByText('No measurements in this period.')).toBeVisible();
		await page.screenshot({ path: test.info().outputPath('stats-body.png'), fullPage: true });
	});
});

test.describe('training stats, little or no history', () => {
	test('a new account sees what to do, not empty axes', async ({ page, request }) => {
		const user = await createUser(request);
		await signIn(page, user, '/app/insights/strength');
		await expect(page.getByTestId('stats-strength')).toContainText(
			'No lifts with a logged weight yet.'
		);
		await expect(page.getByTestId('stats-lift')).toHaveCount(0);

		await page.goto('/app/insights/body');
		await expect(page.getByTestId('insights-body-trend')).toContainText(
			'No weigh-ins in this period.'
		);
	});

	test('two weigh-ins say what is missing instead of a rate', async ({ page, request }) => {
		const user = await createUser(request);
		await seedWeights(request, user, 2);
		await signIn(page, user, '/app/insights/body?range=month');
		const panel = page.getByTestId('insights-body-trend');
		await expect(panel.getByTestId('body-trend-needs')).toContainText('of 5 days with a weigh-in');
		await expect(panel.getByTestId('body-trend-rate')).toHaveCount(0);
		await expect(panel.getByRole('img')).toHaveCount(0);
	});

	test('a lift that needs data fits a phone, with touch-sized controls @mobile', async ({
		page,
		request
	}) => {
		const user = await createUser(request);
		await seedTyped(request, user);
		await settle(request, user);
		await signIn(page, user, '/app/insights/strength?range=month');
		const typed = page.locator(`[data-testid="stats-lift"][data-lift="${TYPED_KEY}"]`);
		await expect(typed).toHaveAttribute('data-state', 'needs_data');
		await expect(typed.getByTestId('stats-lift-needs')).toBeVisible();
		// On a phone, nothing scrolls sideways. (The desktop project runs this
		// test too, where the app header already overflows on every page.)
		if (test.info().project.name === 'mobile') {
			const width = await page.evaluate(
				() => document.documentElement.scrollWidth - window.innerWidth
			);
			expect(width).toBeLessThanOrEqual(0);
		}
		const summary = typed.getByTestId('stats-rep-records').locator('summary');
		const box = await summary.boundingBox();
		expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
		await summary.click();
		await expect(typed.getByTestId('stats-rep-records').getByRole('table')).toBeVisible();
		await page.screenshot({
			path: test.info().outputPath('stats-strength-mobile.png'),
			fullPage: true
		});
	});
});
