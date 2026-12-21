import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { variables } from './env';

// defineEnvVars wraps each schema function as a Standard Schema.
async function parse(name: keyof typeof variables, value: string | undefined): Promise<unknown> {
	const result = await variables[name].schema['~standard'].validate(value);
	if (result.issues) throw new Error(`${name}: ${result.issues.map((i) => i.message).join(', ')}`);
	return result.value;
}

type Vars = Record<string, string>;
type Wrangler = { vars: Vars; env: Record<string, { vars: Vars }> };

describe('3D emblem and mascot (ADRs 0005 and 0006, superseded)', () => {
	it('treats an empty or missing URL as off', async () => {
		for (const name of ['EMBLEM_3D_MODEL_URL', 'MASCOT_3D_MODEL_URL'] as const) {
			expect(await parse(name, ''), name).toBe('');
			expect(await parse(name, undefined), name).toBe('');
		}
	});

	it('is off in production and beta', () => {
		const parsed = ts.parseConfigFileTextToJson(
			'wrangler.jsonc',
			readFileSync('wrangler.jsonc', 'utf8')
		);
		expect(parsed.error).toBeUndefined();
		const wrangler = parsed.config as Wrangler;
		for (const [where, vars] of [
			['production', wrangler.vars],
			['beta', wrangler.env.beta.vars]
		] as const) {
			expect(vars.EMBLEM_3D_MODEL_URL, where).toBe('');
			expect(vars.MASCOT_3D_MODEL_URL, where).toBe('');
		}
	});
});
