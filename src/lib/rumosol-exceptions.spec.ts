import { describe, expect, it, vi } from 'vitest';

const post = vi.fn<(path: string, init: unknown) => Promise<unknown>>();
vi.mock('#lib/server/api.js', () => ({ serverApi: () => ({ POST: post }) }));

import { GET as startGoogle } from '../routes/(public)/auth/google/+server.js';
import { GET as connectStrava } from '../routes/(app)/app/fitness/strava/connect/+server.js';
import { load as stravaPage } from '../routes/(app)/app/fitness/strava/elsewhere/+page.server.js';
import { googleElsewhere, passkeysRefused, stravaElsewhere } from './rumosol-exceptions.js';

const event = (href: string, session?: object) =>
	({ url: new URL(href), locals: { session }, cookies: { set: vi.fn<() => void>() } }) as never;

describe('rumosol.com exceptions', () => {
	it('apply to rumosol.com and nowhere else', () => {
		const rumosol = new URL('https://rumosol.com/login');
		expect([googleElsewhere(rumosol), stravaElsewhere(rumosol), passkeysRefused(rumosol)]).toEqual([
			'https://kheprios.com',
			'https://kheprios.com',
			true
		]);
		for (const site of [
			'https://kheprios.com',
			'http://localhost:5173',
			'https://rumosol.com.evil.test'
		]) {
			const url = new URL(site);
			expect([googleElsewhere(url), stravaElsewhere(url), passkeysRefused(url)]).toEqual([
				'',
				'',
				false
			]);
		}
	});

	it('sends Google sign-in to kheprios.com with next, before asking the API for anything', async () => {
		await expect(async () =>
			startGoogle(event('https://rumosol.com/auth/google?next=%2Fapp%2Fgoals'))
		).rejects.toMatchObject({
			status: 303,
			location: 'https://kheprios.com/auth/google?next=%2Fapp%2Fgoals'
		});
		expect(post).not.toHaveBeenCalled();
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
