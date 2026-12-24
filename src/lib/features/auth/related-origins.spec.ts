import { describe, expect, it } from 'vitest';
import { relatedOrigins } from './related-origins';

describe('relatedOrigins', () => {
	it('lists each origin once, in order, reduced to scheme and host', () => {
		expect(
			relatedOrigins('https://kheprios.com, https://rumosol.com/, https://kheprios.com/login')
		).toEqual({
			origins: ['https://kheprios.com', 'https://rumosol.com']
		});
	});

	it('drops entries that are not https origins', () => {
		expect(
			relatedOrigins('http://evil.example,ftp://x.example,not a url,https://ok.example')
		).toEqual({
			origins: ['https://ok.example']
		});
	});

	it('is absent when nothing is configured', () => {
		expect(relatedOrigins('')).toBeNull();
		expect(relatedOrigins(' , ')).toBeNull();
		expect(relatedOrigins('http://evil.example')).toBeNull();
	});
});
