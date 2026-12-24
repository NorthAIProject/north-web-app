import { describe, expect, it, vi } from 'vitest';

const post = vi.fn<(path: string, init: unknown) => Promise<unknown>>();
vi.mock('#lib/server/api.js', () => ({ serverApi: () => ({ POST: post }) }));

import { GET as startGoogle } from '../routes/(public)/auth/google/+server.js';
import { GET as connectStrava } from '../routes/(app)/app/fitness/strava/connect/+server.js';
import { load as stravaPage } from '../routes/(app)/app/fitness/strava/elsewhere/+page.server.js';
import { stravaElsewhere } from './rumosol-exceptions.js';

const event = (href: string, session?: object) =>
	({ url: new URL(href), locals: { session }, cookies: { set: vi.fn<() => void>() } }) as never;

describe('rumosol.com exceptions', () => {
	it('apply to rumosol.com and nowhere else', () => {
		expect(stravaElsewhere(new URL('https://rumosol.com/login'))).toBe('https://kheprios.com');
		for (const site of [
			'https://kheprios.com',
			'http://localhost:5173',
			'https://rumosol.com.evil.test'
		]) {
			expect(stravaElsewhere(new URL(site))).toBe('');
		}
	});

	it('starts Google sign-in on rumosol.com itself', async () => {
		const consent = 'https://accounts.google.com/o/oauth2/auth?state=s';
		post.mockResolvedValueOnce({ data: { state: 's', url: consent } });
		await expect(async () =>
			startGoogle(event('https://rumosol.com/auth/google'))
		).rejects.toMatchObject({
			status: 302,
			location: consent
		});
		expect(post).toHaveBeenCalledWith('/auth/google/start', {
			body: { redirectUri: 'https://rumosol.com/auth/google/callback' }
		});
		post.mockClear();
	});

	it('explains Strava before anyone leaves', async () => {
		await expect(async () =>
			connectStrava(event('https://rumosol.com/app/fitness/strava/connect', { token: 't' }))
		).rejects.toMatchObject({ status: 303, location: '/app/fitness/strava/elsewhere' });
		expect(post).not.toHaveBeenCalled();
		expect(stravaPage(event('https://rumosol.com/app/fitness/strava/elsewhere'))).toEqual({
			connectUrl: 'https://kheprios.com/app/fitness/strava/connect'
		});
		await expect(async () =>
			stravaPage(event('https://kheprios.com/app/fitness/strava/elsewhere'))
		).rejects.toMatchObject({ location: '/app/fitness/strava/connect' });
	});
});
