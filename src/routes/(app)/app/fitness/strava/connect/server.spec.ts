import { describe, expect, it, vi } from 'vitest';

const post = vi.fn<(path: string, init: unknown) => Promise<unknown>>();
vi.mock('#lib/server/api.js', () => ({ serverApi: () => ({ POST: post }) }));

import { GET } from './+server.js';

const consent = 'https://www.strava.com/oauth/authorize?client_id=1';

describe('GET /app/fitness/strava/connect', () => {
	// rumosol.com does not get this far yet: src/lib/rumosol-exceptions.spec.ts.
	it.each(['https://kheprios.com', 'http://localhost:5173'])(
		'leaves %s for Strava and comes back to the same address',
		async (origin) => {
			post.mockResolvedValue({ data: { authorizeUrl: consent } });
			const event = {
				locals: { session: { token: 't' } },
				url: new URL(`${origin}/app/fitness/strava/connect`)
			};
			await expect(async () =>
				GET(event as unknown as Parameters<typeof GET>[0])
			).rejects.toMatchObject({
				status: 302,
				location: consent
			});
			expect(post).toHaveBeenLastCalledWith('/fitness/strava/connect/web', {
				body: { callbackUrl: `${origin}/app/fitness/strava/callback` }
			});
		}
	);
});
