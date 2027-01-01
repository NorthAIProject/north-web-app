import { describe, expect, it } from 'vitest';
import { moveBox, sizeBox, startBox, type Box } from './face-box.js';

const inside = (b: Box) => b.x >= 0 && b.y >= 0 && b.x + b.w <= 1.000001 && b.y + b.h <= 1.000001;

describe('moveBox', () => {
	it('stops at every edge', () => {
		expect(moveBox(startBox, -5, -5)).toMatchObject({ x: 0, y: 0 });
		const far = moveBox(startBox, 5, 5);
		expect(far.x + far.w).toBeCloseTo(1);
		expect(far.y + far.h).toBeCloseTo(1);
	});
});

describe('sizeBox', () => {
	it('keeps its middle and its shape', () => {
		const start = { x: 0.4, y: 0.4, w: 0.2, h: 0.1 };
		const big = sizeBox(start, 1.5);
		expect(big.x + big.w / 2).toBeCloseTo(0.5);
		expect(big.y + big.h / 2).toBeCloseTo(0.45);
		expect(big.w / big.h).toBeCloseTo(2);
	});

	it('never disappears or leaves the photo, however often it is pressed', () => {
		let small = startBox;
		let big = startBox;
		for (let i = 0; i < 60; i++) {
			small = sizeBox(small, 0.8);
			big = sizeBox(big, 1.25);
		}
		expect(small.w).toBeCloseTo(0.06);
		expect(inside(small)).toBe(true);
		expect(inside(big)).toBe(true);
		expect(big.w).toBeGreaterThan(0.5);
	});
});
