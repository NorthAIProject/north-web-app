// The box that hides a face, as fractions of the photo so it means the same
// place on the preview, on the copy that is read and on the copy that is kept.

export type Box = { x: number; y: number; w: number; h: number };

const MIN_WIDTH = 0.06;
const MAX_WIDTH = 0.9;

/** Where a head usually is when someone fills the frame; the person moves it from there. */
export const startBox: Box = { x: 0.37, y: 0.03, w: 0.26, h: 0.17 };

/** The same box on a photo of any shape: as tall, and as wide as that height needs. */
export function startBoxFor(width: number, height: number): Box {
	const w = Math.min(0.4, (startBox.w * 0.75 * height) / width);
	return { ...startBox, x: (1 - w) / 2, w };
}

const clamp = (v: number, low: number, high: number) => Math.min(Math.max(v, low), high);

/** Moves the box, keeping all of it on the photo. */
export function moveBox(box: Box, dx: number, dy: number): Box {
	return { ...box, x: clamp(box.x + dx, 0, 1 - box.w), y: clamp(box.y + dy, 0, 1 - box.h) };
}

/** Grows or shrinks the box around its middle, keeping its shape and all of it on the photo. */
export function sizeBox(box: Box, factor: number): Box {
	const low = MIN_WIDTH / box.w;
	const high = Math.min(MAX_WIDTH / box.w, MAX_WIDTH / box.h);
	const by = clamp(factor, Math.min(low, 1), Math.max(high, 1));
	const w = box.w * by;
	const h = box.h * by;
	return moveBox({ x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h }, 0, 0);
}
