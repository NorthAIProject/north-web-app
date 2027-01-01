import { describe, expect, it } from 'vitest';
import { nearest, trend } from './trend.js';

const p = (date: string, low: number, high: number, basis?: string) => ({ id: date, date, low, high, basis });

describe('trend', () => {
	it('has nothing to draw from nothing', () => {
		expect(trend([])).toBeNull();
	});

	it('puts checks on a time axis, oldest first, whatever order they came in', () => {
		const t = trend([p('2026-12-31', 18, 21), p('2026-10-02', 20, 23), p('2026-10-12', 19, 22)])!;
		expect(t.points.map((x) => x.date)).toEqual(['2026-10-02', '2026-10-12', '2026-12-31']);
		expect(t.points.map((x) => x.x)).toEqual([0, 11.11, 100]);
		expect(t.bands).toHaveLength(1);
		expect(t.breaks).toEqual([]);
	});

	it('keeps every value, scans included, inside the plot', () => {
		const t = trend([p('2026-10-02', 20, 23), p('2026-12-31', 18, 21)], [{ id: 's', date: '2026-11-10', value: 27.4 }])!;
		for (const x of t.points) {
			expect(x.yHigh).toBeGreaterThanOrEqual(0);
			expect(x.yLow).toBeLessThanOrEqual(100);
			expect(x.yHigh).toBeLessThan(x.yLow);
		}
		expect(t.marks[0].y).toBeGreaterThanOrEqual(0);
		expect(t.yTicks[0].y).toBe(0);
		expect(t.yTicks.at(-1)!.y).toBe(100);
	});

	it('breaks the band where the number began to be worked out another way', () => {
		const t = trend([
			p('2026-09-01', 15, 22, 'tape'),
			p('2026-09-11', 14, 21, 'tape'),
			p('2026-09-21', 19, 22, 'hybrid a'),
			p('2026-10-01', 18, 21, 'hybrid a'),
			p('2026-10-11', 18, 21, 'hybrid b')
		])!;
		expect(t.breaks).toHaveLength(2);
		expect(t.breaks[0]).toBeGreaterThan(t.points[1].x);
		expect(t.breaks[0]).toBeLessThan(t.points[2].x);
		expect(t.breaks[1]).toBeGreaterThan(t.points[3].x);
		// A lone check at the end has no band of its own, only its bar.
		expect(t.bands).toHaveLength(2);
	});

	it('puts a single check in the middle with no band', () => {
		const t = trend([p('2026-10-02', 18, 21)])!;
		expect(t.points[0].x).toBe(50);
		expect(t.bands).toEqual([]);
		expect(t.xTicks).toHaveLength(1);
	});

	it('draws a flat line when a number never moved', () => {
		const t = trend([p('2026-10-02', 90, 90), p('2026-10-12', 90, 90)])!;
		expect(t.points.every((x) => Number.isFinite(x.yLow) && x.yLow === x.yHigh)).toBe(true);
	});
});

describe('nearest', () => {
	it('finds the closest point', () => {
		const points = [{ x: 0 }, { x: 40 }, { x: 100 }];
		expect(nearest(points, 30)).toBe(points[1]);
		expect(nearest([], 30)).toBeUndefined();
	});
});
