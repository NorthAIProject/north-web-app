// The small, dependency-free half of the training stats view: lift links and
// the state rules. Kept out of view.ts (which pulls in the chart builders) so
// Horizon's lift page and the body route can use them without that weight.

/** state is an open string: only "ready" draws a chart. */
export const isReady = (state: string) => state === 'ready';

/** A line needs two points; one dot on an axis reads as a bug, not a trend. */
export const drawable = (points: readonly unknown[]) => points.length >= 2;

/** As many sessions as a state needs. */
const HISTORY_DAYS = 6;

/**
 * Whether a lift's line is drawn. A lift is also "needs_data" when it is
 * trained too seldom for a state, however long its history: that history is
 * still worth seeing. A new lift with a few days says what is missing.
 */
export function showsLine(state: string, points: readonly unknown[]): boolean {
	return isReady(state) ? drawable(points) : points.length >= HISTORY_DAYS;
}

/**
 * An element id for a lift. Keys are catalog slugs or lower-case names with
 * spaces ("cable curl"), and an id cannot hold whitespace.
 */
export function liftAnchor(key: string): string {
	const slug = key
		.toLowerCase()
		.replace(/[^\p{L}\p{N}]+/gu, '-')
		.replace(/^-+|-+$/g, '');
	return `lift-${slug || 'unnamed'}`;
}

/** This lift on the training stats page; its rep records open on arrival. */
export function strengthLiftHref(key: string): string {
	return `/app/insights/strength?lift=${encodeURIComponent(key)}#${liftAnchor(key)}`;
}

/** The lift's forecast on Horizon (same key: GET /horizon/lifts/{key}). */
export function horizonLiftHref(key: string): string {
	return `/app/horizon/lifts/${encodeURIComponent(key)}`;
}

/**
 * The training stats page with some query parameters set (or removed, null)
 * and the rest kept, so the range keeps the month and the month keeps the
 * range. ?lift= is a one-off from Horizon and is dropped.
 */
export function statsHref(
	current: { searchParams: { toString(): string } },
	set: Record<string, string | null>
): string {
	const params = new URLSearchParams(current.searchParams.toString());
	params.delete('lift');
	for (const [k, v] of Object.entries(set)) {
		if (v === null) params.delete(k);
		else params.set(k, v);
	}
	const q = params.toString();
	return `/app/insights/strength${q ? `?${q}` : ''}`;
}
