import { describe, expect, it } from 'vitest';
import { lineWithMarkers } from './chartjs';

describe('lineWithMarkers', () => {
	const spec = lineWithMarkers('lift', {
		labels: ['1 Nov', '4 Nov', '8 Nov'],
		line: {
			label: 'Est. 1RM (kg)',
			values: [100, 102.5, 105],
			colour: 'var(--north-sport-strength)'
		},
		markers: { label: 'Record (kg)', values: [null, 102.5, 105], colour: 'var(--north-success)' },
		lineDots: true,
		title: 'Squat'
	});

	it('draws the line first and the markers as a dots-only series over it', () => {
		expect(spec.variant).toBe('line');
		expect(spec.data.datasets).toHaveLength(2);
		const [line, markers] = spec.data.datasets;
		expect(line.showLine).toBeUndefined();
		expect(line.pointRadius).toBe(2);
		expect(line.borderColor).toBe('var(--north-sport-strength)');
		expect(markers.showLine).toBe(false);
		expect(markers.pointRadius).toBe(4.5);
		expect(markers.borderColor).toBe('var(--north-success)');
	});

	it('leaves gaps where there is no marker, so the table and summary carry only marked days', () => {
		expect(spec.data.datasets[1].data).toEqual([null, 102.5, 105]);
	});

	it('fits the axis to the data and names the chart for screen readers', () => {
		expect(spec.beginAtZero).toBe(false);
		expect(spec.label).toBe('Squat');
		expect(spec.showXLabels && spec.showYLabels && spec.showYGrid).toBe(true);
		expect(spec.showLegend).toBe(false);
	});

	it('takes a marker radius and no line dots by default', () => {
		const weight = lineWithMarkers('w', {
			labels: ['a', 'b'],
			line: { label: 'Trend', values: [80, 79.9], colour: 'x' },
			markers: { label: 'Weigh-in', values: [80.2, 79.5], colour: 'y', radius: 2.5 }
		});
		expect(weight.data.datasets[0].pointRadius).toBe(0);
		expect(weight.data.datasets[1].pointRadius).toBe(2.5);
		expect(weight.class).toBe('min-h-48 w-full');
		expect(weight.rules).toBeUndefined();
	});

	it('passes labelled rules through to the chart', () => {
		const ruled = lineWithMarkers('r', {
			labels: ['a', 'b'],
			line: { label: 'L', values: [1, 2], colour: 'x' },
			markers: { label: 'M', values: [null, 2], colour: 'y' },
			rules: [{ at: 0.5, label: 'Plan edited' }]
		});
		expect(ruled.rules).toEqual([{ at: 0.5, label: 'Plan edited' }]);
	});
});
