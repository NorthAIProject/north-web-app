/**
 * The photos of a progress check, prepared in the browser before anything is
 * sent.
 *
 * A chosen file is drawn once, upright, onto a canvas that stays in memory.
 * Every copy is painted from that canvas with the face already hidden, so the
 * preview, the copy that is read and the copy that is kept show the same
 * thing. A canvas export carries no EXIF, so no location leaves the device.
 *
 * A file the browser cannot draw is refused. Sending the original instead
 * would send its location and an unhidden face.
 */

export type HiddenArea = { x: number; y: number; w: number; h: number };

/** A kept photo's long side: a phone photo lands well under the API's 8 MB. */
export const KEEP_SIDE = 1600;
/** The long side of the copy that is read for an estimate. */
export const READ_SIDE = 1024;

const QUALITY = 0.85;

/** How many blocks a hidden face is reduced to across its width: too few to tell who it is. */
const BLOCKS = 6;

/** Draws a chosen file upright, at most KEEP_SIDE long. Throws when the browser cannot read it. */
export async function loadPhoto(file: File): Promise<HTMLCanvasElement> {
	const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
	try {
		const scale = Math.min(1, KEEP_SIDE / Math.max(bitmap.width, bitmap.height));
		const canvas = document.createElement('canvas');
		canvas.width = Math.max(1, Math.round(bitmap.width * scale));
		canvas.height = Math.max(1, Math.round(bitmap.height * scale));
		context(canvas).drawImage(bitmap, 0, 0, canvas.width, canvas.height);
		return canvas;
	} finally {
		bitmap.close();
	}
}

/** Paints the photo onto target at most side long, with the area reduced to a few flat blocks. */
export function paintPhoto(target: HTMLCanvasElement, source: HTMLCanvasElement, hide: HiddenArea | null, side: number): void {
	const scale = Math.min(1, side / Math.max(source.width, source.height));
	target.width = Math.max(1, Math.round(source.width * scale));
	target.height = Math.max(1, Math.round(source.height * scale));
	const ctx = context(target);
	ctx.drawImage(source, 0, 0, target.width, target.height);
	if (!hide) return;

	const x = Math.floor(hide.x * target.width);
	const y = Math.floor(hide.y * target.height);
	const w = Math.ceil(hide.w * target.width);
	const h = Math.ceil(hide.h * target.height);
	const blocks = document.createElement('canvas');
	blocks.width = BLOCKS;
	blocks.height = Math.max(1, Math.round((BLOCKS * h) / w));
	const small = context(blocks);
	small.drawImage(target, x, y, w, h, 0, 0, blocks.width, blocks.height);
	ctx.imageSmoothingEnabled = false;
	ctx.drawImage(blocks, 0, 0, blocks.width, blocks.height, x, y, w, h);
	ctx.imageSmoothingEnabled = true;
}

/** The photo as a JPEG file, the area hidden in its pixels. */
export async function photoFile(source: HTMLCanvasElement, hide: HiddenArea | null, side: number, name: string): Promise<File> {
	const canvas = document.createElement('canvas');
	paintPhoto(canvas, source, hide, side);
	const blob = await new Promise<Blob | null>((resolve) => {
		canvas.toBlob(resolve, 'image/jpeg', QUALITY);
	});
	if (!blob) throw new Error('the photo could not be encoded');
	return new File([blob], `${name}.jpg`, { type: 'image/jpeg' });
}

/** A photo redrawn at most KEEP_SIDE long, for a caller with no face to hide (a plate of food). */
export async function shrinkPhoto(file: File): Promise<File> {
	return photoFile(await loadPhoto(file), null, KEEP_SIDE, file.name.replace(/\.[^.]+$/, ''));
}

function context(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
	const ctx = canvas.getContext('2d');
	if (!ctx) throw new Error('no 2d context');
	return ctx;
}
