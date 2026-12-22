// The 3D mascot is retired (ADR 0006 superseded): with MASCOT_3D_MODEL_URL
// empty, onboarding's load sends no model and the page renders the flat
// idle mascot, not the 3D mount point.
import { render } from 'svelte/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

const env = vi.hoisted(() => ({ MASCOT_3D_MODEL_URL: '' }));
vi.mock('$app/env/private', () => env);
vi.mock('#lib/server/api.js', () => ({
	serverApi: () => ({
		GET: () =>
			Promise.resolve({
				data: {
					needsOnboarding: true,
					focusAreas: ['fitness'],
					coachingStyles: ['direct'],
					firstWeek: false,
					firstWeekTemplates: []
				}
			})
	})
}));
vi.mock('$app/state', () => ({
	page: { data: { emblem3dModel: null }, url: new URL('https://kheprios.com/app/onboarding') }
}));
vi.mock('#lib/i18n/index.js', async (importOriginal) => ({
	...(await importOriginal<typeof import('#lib/i18n/index.js')>()),
	useI18n: () => ({ locale: 'en', t: (key: string) => key, tf: (key: string) => key })
}));

import Page from './+page.svelte';
import { load } from './+page.server';

type Loaded = { choices: unknown; mascot3dModel: string | null; emblem3dModel?: null };
const runLoad = () =>
	(load as unknown as (e: unknown) => Promise<Loaded>)({
		locals: { session: { user: { needsOnboarding: true } } }
	});

describe('onboarding mascot', () => {
	afterEach(() => {
		env.MASCOT_3D_MODEL_URL = '';
	});

	it('sends no 3D model and leaves the layout emblem alone when the URL is empty', async () => {
		const data = await runLoad();
		expect(data.mascot3dModel).toBeNull();
		expect('emblem3dModel' in data).toBe(false);
	});

	it('renders the flat idle mascot', async () => {
		const data = await runLoad();
		const body = render(Page, { props: { data, form: null } as never }).body;
		expect(body).not.toContain('mascot-3d');
		expect(body).toContain('north-mascot');
		expect(body).toContain('/assets/brand/solar/mascot/rumosol-idle-320.webp');
	});

	it('mounts the 3D mascot only when a model URL is set', async () => {
		env.MASCOT_3D_MODEL_URL = '/assets/models/mascot-test.glb';
		const data = await runLoad();
		expect(data.mascot3dModel).toBe('/assets/models/mascot-test.glb');
		expect(render(Page, { props: { data, form: null } as never }).body).toContain('mascot-3d');
	});
});
