// The two calls the new-check page makes from the browser. Both are multipart,
// so the photos go straight from memory and are never written to a form.

import { browserApi } from '#lib/api/client.js';
import type { components } from '#lib/api/generated/schema.js';
import type { BodyFatSetup, CheckRequest } from './form.js';
import type { Pose } from './view.js';

export type BodyFatResult = components['schemas']['BodyFatResult'];
export type PhotoFiles = Partial<Record<Pose, File>>;

function multipart(part: string, json: object, photos: PhotoFiles): FormData {
	const body = new FormData();
	body.set(part, JSON.stringify(json));
	for (const [pose, file] of Object.entries(photos)) if (file) body.set(pose, file, file.name);
	return body;
}

const asForm = { bodySerializer: (b: unknown) => b as FormData };

/** Asks for a body fat range from the photos, which the API does not store. */
export async function readBodyFat(setup: BodyFatSetup, photos: PhotoFiles): Promise<BodyFatResult> {
	const body = multipart('setup', setup, photos) as never;
	const { data } = await browserApi().POST('/progress/checks/body-fat', { body, ...asForm });
	return data!;
}

/** Saves a check with the photos to keep, and returns its id. */
export async function saveCheck(check: CheckRequest, photos: PhotoFiles): Promise<string> {
	const body = multipart('check', check, photos) as never;
	const { data } = await browserApi().POST('/progress/checks', { body, ...asForm });
	return data!.check.id;
}
