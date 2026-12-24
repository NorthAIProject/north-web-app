import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { parse, stringify } from 'devalue';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { api, createUser, signIn, webUrl, type TestUser } from './helpers';

// Go: web/planimport (meal side) — upload, review, save, and AI generation.

async function withTarget(request: APIRequestContext, user: TestUser) {
	await api(request, user, 'PUT', '/calculator/biometrics', {
		weightKg: 80,
		heightCm: 180,
		dateOfBirth: '1990-05-01',
		sex: 'male'
	});
	await api(request, user, 'POST', '/calculator/plan', {
		activityLevel: 'moderate',
		goal: 'maintenance',
		macroSplit: 'moderate_carb'
	});
}

/** A food line's name as the file gave it (the table's first column). */
const foodCell = (page: Page, name: string) => page.locator('td div.font-medium', { hasText: new RegExp(`^${name}$`) });

const csv = path.join(import.meta.dirname, 'fixtures', 'meal-plan.csv');

test('meal plan import: upload, review, remove a food, save', async ({ page, request }) => {
	const user = await createUser(request);
	await withTarget(request, user);
	await signIn(page, user, '/app/nutrition/import');
	await expect(page.getByRole('heading', { name: 'Import a plan' })).toBeVisible();

	await page.locator('input[type=file]').setInputFiles(csv);
	await expect(page.getByRole('heading', { name: 'Check your meal plan' })).toBeVisible();
	await expect(foodCell(page, 'Rolled oats')).toBeVisible();
	await expect(foodCell(page, 'Chicken breast')).toBeVisible();

	// A remove button posts the whole draft to the review route.
	await page.getByRole('button', { name: 'Remove Chicken breast' }).click();
	await expect(page).toHaveURL(/\/app\/nutrition\/import\/review$/);
	await expect(foodCell(page, 'Chicken breast')).toHaveCount(0);
	await expect(foodCell(page, 'Rolled oats')).toBeVisible();

	// No carb type is chosen yet, so saving is refused and says why.
	await page.getByRole('button', { name: 'Save plan' }).click();
	await expect(page.locator('[data-slot=alert][data-variant=destructive], [data-slot=alert]').first()).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Check your meal plan' })).toBeVisible();

	await page.locator('input[name=name]').fill('Imported e2e plan');
	await page.locator('[data-slot=popover-trigger][role=combobox]').nth(1).click();
	await page.getByRole('option', { name: /^Mid carb/ }).click();
	// Nothing in the local catalog may match: keep the file's own macros.
	await page.locator('[data-slot=popover-trigger][role=combobox]').nth(2).click();
	await page.getByRole('option', { name: "Save as my own food (file's macros)" }).click();
	await page.getByRole('button', { name: 'Save plan' }).click();
	await page.waitForURL(/\/app\/nutrition\/plans\/[0-9a-f-]{36}/);
	const plans = await api(request, user, 'GET', '/nutrition/plans');
	expect(plans.plans.map((p: { name: string }) => p.name)).toContain('Imported e2e plan');
});

const workoutCsv = 'day,exercise,sets,reps\nMonday,Goblet Squat,3,8\nMonday,Push-up,3,10';

/** Fills in what the meal fixture leaves open, and saves it. */
async function saveMealPlan(page: Page, name: string) {
	await page.locator('input[name=name]').fill(name);
	await page.locator('[data-slot=popover-trigger][role=combobox]').nth(1).click();
	await page.getByRole('option', { name: /^Mid carb/ }).click();
	await expect(page.getByRole('option')).toHaveCount(0);
	const foods = page.locator('[data-slot=popover-trigger][role=combobox]');
	for (let i = 2; i < (await foods.count()); i++) {
		await foods.nth(i).click();
		await page.getByRole('option', { name: "Save as my own food (file's macros)" }).click();
		// The next list must not open over this one closing.
		await expect(page.getByRole('option')).toHaveCount(0);
	}
	await page.getByRole('button', { name: 'Save plan' }).click();
}

test('a meal plan picked from Training is imported as a meal plan', async ({ page, request }) => {
	const user = await createUser(request);
	await withTarget(request, user);
	await signIn(page, user, '/app/training/import');
	await page.locator('input[type=file]').setInputFiles(csv);
	await expect(page.getByRole('heading', { name: 'Check your meal plan' })).toBeVisible();
	await expect(page.getByText("This is a meal plan. Once saved, it's in Nutrition.")).toBeVisible();
	await saveMealPlan(page, 'From Training');
	await page.waitForURL(/\/app\/nutrition\/plans\/[0-9a-f-]{36}/);
});

test('a file with both plans: each is reviewed and saved in turn', async ({ page, request }) => {
	const user = await createUser(request);
	await withTarget(request, user);
	await signIn(page, user, '/app/nutrition/import');

	// Only the model finds two plans in one file, and the test server's is a
	// fake: read each kind from its own sheet and answer with both.
	const read = async (name: string, body: Buffer) => {
		const res = await page.request.post('/app/nutrition/import', {
			headers: { origin: webUrl, 'x-sveltekit-action': 'true', accept: 'application/json' },
			multipart: { file: { name, mimeType: 'text/csv', buffer: body } }
		});
		return (parse((await res.json()).data) as { found: Record<string, unknown> }).found;
	};
	const { workout } = await read('workout.csv', Buffer.from(workoutCsv));
	const { meal } = await read('meal.csv', readFileSync(csv));
	await page.route('**/app/nutrition/import', async (route) => {
		if (route.request().method() !== 'POST') return route.fallback();
		const res = await route.fetch();
		const answer = await res.json();
		await route.fulfill({ response: res, json: { ...answer, data: stringify({ found: { workout, meal } }) } });
	});

	await page.locator('input[type=file]').setInputFiles(csv);
	await expect(page.getByText('This file has a workout plan and a meal plan.')).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Check your meal plan' })).toBeVisible();

	// Refused for want of a carb type: still here, with the other plan waiting.
	// Wait for the refusal itself: it redraws the form, over anything typed before it.
	await page.getByRole('button', { name: 'Save plan' }).click();
	await expect(page.getByText("Choose a carb type for the plan.")).toBeVisible();
	await expect(page.getByRole('button', { name: 'Skip this plan' })).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Check your meal plan' })).toBeVisible();

	await saveMealPlan(page, 'Both: meals');
	await expect(page.getByRole('heading', { name: 'Check your workout plan' })).toBeVisible();
	await page.locator('input[name=name]').fill('Both: training');
	await page.getByRole('button', { name: 'Save plan' }).click();
	await page.waitForURL(/\/app\/training\/[0-9a-f-]{36}$/);
	await expect(page.getByRole('heading', { name: 'Both: training' })).toBeVisible();

	const plans = await api(request, user, 'GET', '/nutrition/plans');
	expect(plans.plans.map((p: { name: string }) => p.name)).toContain('Both: meals');
});

test('meal plan import refuses a missing file', async ({ page, request }) => {
	const user = await createUser(request);
	await signIn(page, user, '/app/nutrition/import');
	const res = await page.request.post('/app/nutrition/import', {
		headers: { origin: webUrl, 'x-sveltekit-action': 'true' },
		multipart: { other: 'x' }
	});
	expect(await res.text()).toContain('planimport.err.nofile');
});

test('meal plan generation asks for a target first', async ({ page, request }) => {
	const user = await createUser(request);
	await signIn(page, user, '/app/nutrition/plans/generate');
	await expect(page.getByText("Meal plans are built to your macro target, and you haven't worked one out yet.")).toBeVisible();
	await expect(page.getByRole('link', { name: 'Open the calculator' })).toBeVisible();
});

test('meal plan generation drafts a plan for review', async ({ page, request }) => {
	test.setTimeout(90_000);
	const user = await createUser(request);
	await withTarget(request, user);
	await signIn(page, user, '/app/nutrition/plans/generate');
	await expect(page.getByRole('heading', { name: 'Build your meal plan' })).toBeVisible();
	await page.getByLabel('Foods to leave out').fill('peanuts, mushrooms');
	await page.getByRole('button', { name: 'Build my plan' }).click();
	// The fake provider either drafts a plan (review) or reports that none fitted.
	await expect(
		page.getByRole('heading', { name: 'Check your meal plan' }).or(page.getByText(/couldn't build a plan/))
	).toBeVisible({ timeout: 60_000 });
	const intake = await api(request, user, 'GET', '/nutrition/plans/intake');
	expect(intake.intake.exclusions).toEqual(['peanuts', 'mushrooms']);
});
