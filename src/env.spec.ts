import { describe, expect, it } from 'vitest';
import { variables } from './env';

// defineEnvVars wraps each schema function as a Standard Schema.
async function parse(name: keyof typeof variables, value: string | undefined): Promise<unknown> {
	const result = await variables[name].schema['~standard'].validate(value);
	if (result.issues) throw new Error(`${name}: ${result.issues.map((i) => i.message).join(', ')}`);
	return result.value;
}

describe('WEBAUTHN_RELATED_ORIGINS', () => {
	it('defaults to the production list and can be emptied', async () => {
		expect(await parse('WEBAUTHN_RELATED_ORIGINS', undefined)).toBe(
			'https://kheprios.com,https://rumosol.com'
		);
		expect(await parse('WEBAUTHN_RELATED_ORIGINS', '')).toBe('');
	});
});
