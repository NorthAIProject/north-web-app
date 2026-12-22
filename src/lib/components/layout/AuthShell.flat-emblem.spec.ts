// The 3D emblem is retired (ADR 0005 superseded): with no model URL the
// signed-out shell renders the flat emblem and no 3D mount point.
import { createRawSnippet } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
	page: {
		data: { emblem3dModel: null as string | null },
		url: new URL('https://kheprios.com/login')
	}
}));
vi.mock('$app/state', () => state);
vi.mock('#lib/i18n/index.js', async (importOriginal) => ({
	...(await importOriginal<typeof import('#lib/i18n/index.js')>()),
	useI18n: () => ({ locale: 'en', t: (key: string) => key })
}));

import AuthShell from './AuthShell.svelte';

const children = createRawSnippet(() => ({ render: () => '<p>form</p>' }));
const html = () => render(AuthShell, { props: { title: 'Sign in', children } }).body;

describe('AuthShell emblem', () => {
	it('renders the flat emblem when there is no 3D model', () => {
		state.page.data.emblem3dModel = null;
		const body = html();
		expect(body).not.toContain('emblem-3d');
		expect(body).toContain('/assets/brand/solar/rumosol-emblem-small.svg');
		expect(body).toContain('<p>form</p>');
	});

	it('adds the 3D mount point only when a model URL is set', () => {
		state.page.data.emblem3dModel = '/assets/models/emblem-test.glb';
		expect(html()).toContain('emblem-3d');
	});
});
