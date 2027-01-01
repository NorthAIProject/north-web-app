// What the progress pages need to know about the person: their units, and the
// weight, height, age and sex the calculator holds.

import type { RequestEvent } from '@sveltejs/kit';
import { serverApi } from '#lib/server/api.js';
import { UNITS_METRIC } from '#lib/units.js';

/** The person's units, metric when unset or unreadable. */
export async function unitsFor(event: RequestEvent): Promise<string> {
	try {
		const { data } = await serverApi(event).GET('/settings/preferences');
		return data?.unitsSystem || UNITS_METRIC;
	} catch {
		return UNITS_METRIC;
	}
}

export type Person = { weightKg?: number; heightCm?: number; sex?: string; ageGate: '' | 'birth_date' | 'under_18' };

/** The measurements on file. None recorded also means no birth date, so no body fat. */
export async function personFor(event: RequestEvent): Promise<Person> {
	const { data } = await serverApi(event).GET('/calculator');
	const bio = data?.biometrics;
	if (!bio) return { ageGate: 'birth_date' };
	return { weightKg: bio.weightKg, heightCm: bio.heightCm, sex: bio.sex, ageGate: bio.ageYears < 18 ? 'under_18' : '' };
}
