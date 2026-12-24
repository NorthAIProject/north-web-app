import { beforeEach, describe, expect, it, vi } from 'vitest';

const env = { NORTH_API_URL: '', GO_ORIGIN: '' };
vi.mock('$app/env/private', () => ({
	get NORTH_API_URL() {
		return env.NORTH_API_URL;
	},
	get GO_ORIGIN() {
		return env.GO_ORIGIN;
	}
}));

import { apiBaseUrl, goOrigin } from './config.js';

const at = (site: string) => new URL('/login', site);

describe('where calls to north-client go', () => {
	beforeEach(() => {
		env.NORTH_API_URL = 'https://kheprios.com/api/v1';
		env.GO_ORIGIN = 'https://kheprios.com';
	});

	it('stays in the zone of a rumosol.com visit', () => {
		expect(apiBaseUrl(at('https://rumosol.com'))).toBe('https://rumosol.com/api/v1');
		expect(goOrigin(at('https://rumosol.com'))).toBe('https://rumosol.com');
	});

	it.each([
		'https://kheprios.com',
		'http://localhost:5173',
		'https://khepri-web.example.workers.dev',
		'https://www.rumosol.com',
		'https://rumosol.com.evil.test',
		'https://evil.test',
		'https://constructor'
	])('is as configured for %s', (site) => {
		expect(apiBaseUrl(at(site))).toBe('https://kheprios.com/api/v1');
		expect(goOrigin(at(site))).toBe('https://kheprios.com');
	});

	it('leaves a local API and an unset passthrough alone', () => {
		env.NORTH_API_URL = 'http://localhost:8090/api/v1';
		env.GO_ORIGIN = '';
		expect(apiBaseUrl(at('https://rumosol.com'))).toBe('http://localhost:8090/api/v1');
		expect(goOrigin(at('https://rumosol.com'))).toBe('');
	});
});
