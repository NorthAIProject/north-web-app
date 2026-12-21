import { describe, expect, it, vi } from 'vitest';

const env = vi.hoisted(() => ({ EMBLEM_3D_MODEL_URL: '' }));
vi.mock('$app/env/private', () => env);

import { load } from './+layout.server';

type Loaded = { emblem3dModel: string | null };
const runLoad = () =>
	(load as unknown as (e: unknown) => Loaded)({ locals: { locale: 'en', appearance: 'dark' } });

describe('root layout emblem', () => {
	it('sends no 3D emblem model when the URL is empty (ADR 0005 superseded)', () => {
		expect(runLoad().emblem3dModel).toBeNull();
	});
});
