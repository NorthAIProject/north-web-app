// The small, dependency-free half of the training stats view: lift links and
// the state rules. Kept out of view.ts (which pulls in the chart builders) so
// Horizon's lift page and the body route can use them without that weight.

/** state is an open string: only "ready" draws a chart. */
export const isReady = (state: string) => state === 'ready';

/** A line needs two points; one dot on an axis reads as a bug, not a trend. */
export const drawable = (points: readonly unknown[]) => points.length >= 2;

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
