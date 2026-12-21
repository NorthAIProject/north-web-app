import { expect, test, type APIRequestContext } from '@playwright/test';
import { api, createUser, sessionCookies, type TestUser } from './helpers';

// Training stats, the panels beside strength: what changed
// (GET /training-stats/changes), the plan week by week (/plan) and training
// balance (/balance). Each describe signs in once and shares the session's
// cookies across its tests.
//
// The default month moves to the month before during a month's first six
// days, so the month assertions read the month the page shows rather than
// the calendar.

test.describe.configure({ timeout: 120_000 });

type Cookies = Awaited<ReturnType<typeof sessionCookies>>;

const day = 24 * 3600 * 1000;
const ago = (days: number) => {
	if (days === 0) return new Date(Date.now() - 60_000).toISOString();
	const d = new Date(Date.now() - days * day);
	d.setUTCHours(7, 0, 0, 0);
	return d.toISOString();
};

/** Squat and bench twice a week for ten weeks: both months, every balance week. */
async function seedTraining(request: APIRequestContext, user: TestUser) {
	for (let d = 70; d >= 1; d -= 3) {
		for (const [name, base] of [
			['Barbell Squat', 90],
			['Barbell Bench Press - Medium Grip', 60]
		] as const) {
			await api(request, user, 'POST', '/lifts/sets', {
				exerciseName: name,
				setNumber: 0,
				weightKg: base + (70 - d) * 0.25,
				reps: 5,
				rir: 2,
				performedAt: ago(d)
			});
		}
	}
}

/** A typed-in exercise the catalogue does not know: its sets count toward no muscle. */
async function seedTyped(request: APIRequestContext, user: TestUser) {
	await api(request, user, 'POST', '/lifts/sets', {
		exerciseName: 'Zercher Hold Etwo',
		setNumber: 0,
		weightKg: 40,
		reps: 5,
		rir: 2,
		performedAt: ago(4)
	});
}

/** A plan imported today: it has no finished week yet, and no earlier week has a range. */
async function seedPlan(request: APIRequestContext, user: TestUser) {
	await api(request, user, 'POST', '/training/import', {
		name: 'Panels plan',
		unparsed: [],
		days: [
			{
				label: 'Full body',
				weekday: 'Monday',
				exercises: [
					{ name: 'Barbell Squat', sets: 3, reps: '5', load: '', notes: '', flags: [] },
					{
						name: 'Barbell Bench Press - Medium Grip',
						sets: 3,
						reps: '5',
						load: '',
						notes: '',
						flags: []
					}
				]
			}
		]
	});
}

async function settle(request: APIRequestContext, user: TestUser) {
	const unseen = (await api(request, user, 'GET', '/awards/unseen')) as {
		awards?: { id: string }[];
	};
	for (const a of unseen.awards ?? []) await api(request, user, 'POST', `/awards/${a.id}/seen`);
}

function prevMonth(month: string): string {
	const [y, m] = month.split('-').map(Number);
	const t = y * 12 + m - 2;
	return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`;
}

test.describe('training stats panels, with training and a new plan', () => {
	test.describe.configure({ mode: 'serial' });
	let user: TestUser;
	let cookies: Cookies;

	test.beforeAll(async ({ request, browser }) => {
		test.setTimeout(180_000);
		user = await createUser(request);
		await seedTraining(request, user);
		await seedTyped(request, user);
		await seedPlan(request, user);
		await settle(request, user);
		cookies = await sessionCookies(browser, user);
	});

	test.beforeEach(async ({ context }) => {
		await context.addCookies(cookies);
	});

	test('the page asks its four questions in order, and the range belongs to strength', async ({
		page
	}) => {
		await page.goto('/app/insights/strength');
		// Balance, the last and largest panel, loads after the others.
		await expect(page.getByTestId('stats-balance')).toBeVisible();
		const order = await page
			.locator('[data-testid^="stats-"][aria-labelledby]')
			.evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')));
		expect(order).toEqual(['stats-changes', 'stats-plan', 'stats-strength', 'stats-balance']);
		// The range selector sits in the strength section, not the page header.
		await expect(
			page.getByTestId('stats-range').getByRole('radio', { name: 'Last 90 days' })
		).toHaveAttribute('aria-checked', 'true');
		await expect(page.locator('header').getByRole('radio')).toHaveCount(0);
		await expect(page.getByTestId('stats-range')).toContainText('strength charts only');
	});

	test('what changed: a ranked list or the read, and a month control with no future', async ({
		page
	}) => {
		await page.goto('/app/insights/strength');
		const panel = page.getByTestId('stats-changes');
		await expect(panel.getByTestId('stats-changes-read')).not.toBeEmpty();
		const label = panel.getByTestId('stats-month-label');
		const shown = (await label.getAttribute('data-month'))!;
		expect(shown).toMatch(/^\d{4}-\d{2}$/);
		const items = panel.getByTestId('stats-change');
		for (const item of await items.all()) {
			await expect(item).toHaveAttribute('data-direction', /\S/);
			await expect(item.locator('p').first()).not.toBeEmpty();
		}
		// One step back, and forward again; the month shown now never offers a next month.
		const now = new Date();
		const current = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
		if (shown === current) {
			await expect(panel.getByTestId('stats-month-next')).toHaveAttribute('aria-disabled', 'true');
		}
		await panel.getByTestId('stats-month-prev').click();
		await expect(page).toHaveURL(new RegExp(`month=${prevMonth(shown)}`));
		await expect(label).toHaveAttribute('data-month', prevMonth(shown));
		await expect(panel.getByTestId('stats-month-next')).toHaveAttribute(
			'href',
			new RegExp(`month=${shown}`)
		);
		// The range keeps the month, and the month keeps the range.
		await page.getByTestId('stats-range').getByRole('radio', { name: 'Last 30 days' }).click();
		await expect(page).toHaveURL(/range=month/);
		await expect(page).toHaveURL(new RegExp(`month=${prevMonth(shown)}`));
	});

	test('the plan: a plan with no finished week says so, and nothing reads as missed', async ({
		page
	}) => {
		await page.goto('/app/insights/strength');
		const panel = page.getByTestId('stats-plan');
		await expect(panel.locator('[data-state]').first()).toHaveAttribute('data-state', 'waiting');
		await expect(panel.getByTestId('stats-plan-needs')).not.toBeEmpty();
		await expect(panel.getByTestId('stats-plan-headline')).toHaveCount(0);
		const chart = panel.getByTestId('stats-plan-chart');
		await expect(chart).toHaveAttribute('aria-label', /Planned and finished sessions per week/);
		const weeks = chart.locator('[data-plan-week]');
		await expect(weeks).toHaveCount(12);
		await expect(weeks.last()).toHaveAttribute('data-status', 'running');
		await expect(chart.locator('[data-status="short"]')).toHaveCount(0);
		await expect(chart.locator('[data-status="rest"]')).toHaveCount(11);
		await expect(panel.getByTestId('stats-plan-running')).toHaveText('This week so far');
		// A table of every week for screen readers.
		await expect(panel.locator('.sr-only table tbody tr')).toHaveCount(12);
		await expect(panel.getByTestId('stats-plan-revisions')).toContainText('Panels plan');
	});

	test('balance: the last finished week first, no range before the plan, and the other weeks a step away', async ({
		page
	}) => {
		await page.goto('/app/insights/strength');
		const panel = page.getByTestId('stats-balance');
		const label = panel.getByTestId('stats-week-label');
		await expect(label).toHaveAttribute('data-running', 'false');
		// The plan began this week, so the week shown has no range to draw.
		await expect(panel.getByTestId('stats-balance-noplan')).toBeVisible();
		const chart = panel.getByTestId('stats-muscles-chart');
		await expect(chart.locator('[data-muscle]').first()).toBeVisible();
		await expect(chart.locator('[data-place="none"]').first()).toBeVisible();
		await expect(panel.getByTestId('stats-balance-read')).not.toBeEmpty();
		// The description says why these counts differ from the training page's card.
		await expect(panel).toContainText('0.4 for the ones that assist');

		const first = await label.getAttribute('data-week');
		await panel.getByTestId('stats-week-next').click();
		await expect(label).toHaveAttribute('data-running', 'true');
		await expect(label).toContainText('still running');
		// The plan is in force this week, so its range is drawn.
		await expect(panel.getByTestId('stats-balance-noplan')).toHaveCount(0);
		await expect(chart.locator('[data-muscle]:not([data-place="none"])').first()).toBeVisible();
		await expect(panel.getByTestId('stats-week-next')).toBeDisabled();
		await panel.getByTestId('stats-week-prev').click();
		await panel.getByTestId('stats-week-prev').click();
		await expect(label).not.toHaveAttribute('data-week', first!);

		// Pairs and load cover all the weeks, outside the week control.
		await expect(panel.locator('[data-pair]')).toHaveCount(2);
		await expect(panel.locator('[data-pair="push_pull"] [data-side]')).toHaveCount(2);
		const load = panel.getByTestId('stats-load');
		await expect(load.locator('[data-load-week]')).toHaveCount(8);
		await expect(load.getByTestId('stats-load-read')).not.toBeEmpty();
		await expect(panel.getByTestId('stats-unmapped')).toContainText('outside the catalogue');
	});

	test('fits a phone, with touch-sized month and week controls @mobile', async ({ page }) => {
		await page.goto('/app/insights/strength');
		await expect(
			page.getByTestId('stats-muscles-chart').locator('[data-muscle]').first()
		).toBeVisible();
		if (test.info().project.name === 'mobile') {
			const width = await page.evaluate(
				() => document.documentElement.scrollWidth - window.innerWidth
			);
			expect(width).toBeLessThanOrEqual(0);
		}
		for (const id of ['stats-month-prev', 'stats-week-prev', 'stats-week-next']) {
			const box = await page.getByTestId(id).boundingBox();
			expect(box?.height ?? 0, id).toBeGreaterThanOrEqual(44);
			expect(box?.width ?? 0, id).toBeGreaterThanOrEqual(44);
		}
	});
});

test.describe('training stats panels, with nothing logged', () => {
	test.describe.configure({ mode: 'serial' });
	let cookies: Cookies;

	test.beforeAll(async ({ request, browser }) => {
		const user = await createUser(request);
		cookies = await sessionCookies(browser, user);
	});

	test.beforeEach(async ({ context }) => {
		await context.addCookies(cookies);
	});

	test('each panel says what is missing, calmly', async ({ page }) => {
		await page.goto('/app/insights/strength');
		const changes = page.getByTestId('stats-changes');
		await expect(changes.getByTestId('stats-change')).toHaveCount(0);
		await expect(changes.getByTestId('stats-changes-read')).not.toBeEmpty();

		const plan = page.getByTestId('stats-plan');
		await expect(plan.locator('[data-state]').first()).toHaveAttribute('data-state', 'none');
		await expect(plan.getByRole('link', { name: 'See training plans' })).toHaveAttribute(
			'href',
			'/app/training/plans'
		);
		await expect(plan.getByTestId('stats-plan-chart')).toHaveCount(0);

		const balance = page.getByTestId('stats-balance');
		await expect(balance.getByTestId('stats-balance-needs')).not.toBeEmpty();
		await expect(balance.getByTestId('stats-muscles-chart')).toHaveCount(0);
		await expect(page.getByTestId('stats-panel-error')).toHaveCount(0);
	});

	test('a month the API refuses fails its own panel, and the rest of the page stands', async ({
		page
	}) => {
		await page.goto('/app/insights/strength?month=2099-01');
		const changes = page.getByTestId('stats-changes');
		await expect(changes.getByTestId('stats-panel-error')).toBeVisible();
		await expect(changes.getByRole('button', { name: 'Try again' })).toBeVisible();
		// The month control still offers a way back, to the current month.
		const now = new Date();
		const current = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
		await expect(changes.getByTestId('stats-month-prev')).toHaveAttribute(
			'href',
			new RegExp(`month=${current}`)
		);
		await expect(page.getByTestId('stats-plan').locator('[data-state="none"]')).toBeVisible();
		await expect(page.getByTestId('stats-strength')).toBeVisible();
		await expect(page.getByTestId('stats-panel-error')).toHaveCount(1);
	});
});
