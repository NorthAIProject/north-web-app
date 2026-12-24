import { beforeEach, describe, expect, it, vi } from 'vitest';

const env = vi.hoisted(() => ({ WEBAUTHN_RELATED_ORIGINS: '' }));
vi.mock('$app/env/private', () => env);

import { GET } from './+server';

const call = () => (GET as () => Response)();

describe('GET /.well-known/webauthn', () => {
	beforeEach(() => {
		env.WEBAUTHN_RELATED_ORIGINS = 'https://kheprios.com,https://rumosol.com';
	});

	it('serves the related origins as JSON', async () => {
		const res = call();
		expect(res.status).toBe(200);
		expect(res.headers.get('content-type')).toBe('application/json');
		expect(await res.json()).toEqual({ origins: ['https://kheprios.com', 'https://rumosol.com'] });
	});

	it('is a 404 when no origin is configured', () => {
		env.WEBAUTHN_RELATED_ORIGINS = '';
		expect(call).toThrow(expect.objectContaining({ status: 404 }));
	});
});
