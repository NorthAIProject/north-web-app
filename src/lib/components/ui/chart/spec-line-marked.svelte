<!--
	SpecChart's line chart when a series is dots only (showLine: false): PR
	markers over an e1RM line, raw weigh-ins under a trend. Every series is
	drawn with its own radius and stroke. SpecChart loads this with import()
	only for such a chart: LayerChart's Points is otherwise a lazy chunk, and
	importing it from spec-chart.svelte would put it on every chart route.

	Rules (plan changes) are dashed vertical lines under the series, each with
	a short word at its top; between two labels they sit in proportion.
-->
<script lang="ts">
	import type { ComponentProps } from 'svelte';
	import { LineChart, Points, Spline } from 'layerchart';
	import ChartTooltip from './chart-tooltip.svelte';
	import type { ChartSpecDataset, ChartSpecRule } from './spec-types.js';

	type LineProps = ComponentProps<typeof LineChart>;

	let {
		datasets,
		labels,
		rules = [],
		colourOf,
		curve,
		...chart
	}: {
		datasets: ChartSpecDataset[];
		labels: string[];
		rules?: ChartSpecRule[];
		colourOf: (j: number) => string;
		curve: NonNullable<ComponentProps<typeof Spline>['curve']>;
		data: LineProps['data'];
		series: LineProps['series'];
		yDomain: LineProps['yDomain'];
		yNice: LineProps['yNice'];
		yBaseline: LineProps['yBaseline'];
		axis: LineProps['axis'];
		grid: LineProps['grid'];
		legend: LineProps['legend'];
		padding: LineProps['padding'];
		props: LineProps['props'];
	} = $props();

	// Large markers (records) get a ring in the page colour, which lifts them
	// off the line; small dense dots (weigh-ins) would be all ring.
	const ringed = (d: ChartSpecDataset) => d.showLine === false && (d.pointRadius ?? 0) >= 4;

	type Scale = ((v: string) => number | undefined) & { bandwidth?: () => number };
	/** The x of a label index; a fraction lands in proportion between two labels. */
	function xAt(scale: Scale, at: number): number | null {
		const lo = Math.max(0, Math.min(labels.length - 1, Math.floor(at)));
		const hi = Math.min(labels.length - 1, lo + 1);
		const half = (scale.bandwidth?.() ?? 0) / 2;
		const a = scale(labels[lo]);
		const b = scale(labels[hi]);
		if (a === undefined || b === undefined) return null;
		return a + half + (b - a) * (at - lo);
	}

	const visible = (context: { series: { visibleSeries: { key: string }[] } }, key: string) =>
		context.series.visibleSeries.some((s) => s.key === key);
</script>

<LineChart x="label" rule={false} {...chart}>
	{#snippet belowMarks({ context })}
		{#each rules as r, i (i)}
			{@const x = xAt(context.xScale as Scale, r.at)}
			{#if x !== null}
				<g class="text-muted-foreground" data-chart-rule={r.label}>
					<line
						x1={x}
						x2={x}
						y1={10}
						y2={context.height}
						stroke="currentColor"
						stroke-width="1"
						stroke-dasharray="3 3"
					/>
					<!-- Past the middle the word reads leftward, so it never runs off the plot. -->
					<text
						x={x > context.width / 2 ? x - 3 : x + 3}
						y={8}
						text-anchor={x > context.width / 2 ? 'end' : 'start'}
						class="fill-muted-foreground text-[10px]">{r.label}</text
					>
				</g>
			{/if}
		{/each}
	{/snippet}
	{#snippet marks({ context })}
		{#each datasets as d, j (j)}
			{#if d.showLine !== false && visible(context, `s${j}`)}
				<Spline seriesKey={`s${j}`} {curve} strokeWidth={d.borderWidth || 2} />
			{/if}
		{/each}
	{/snippet}
	{#snippet points({ context })}
		{#each datasets as d, j (j)}
			{#if (d.pointRadius ?? 0) > 0 && visible(context, `s${j}`)}
				<Points
					seriesKey={`s${j}`}
					r={d.pointRadius}
					fill={colourOf(j)}
					stroke={ringed(d) ? 'var(--background)' : 'none'}
					strokeWidth={ringed(d) ? 1.5 : 0}
				/>
			{/if}
		{/each}
	{/snippet}
	{#snippet tooltip()}
		<ChartTooltip />
	{/snippet}
</LineChart>
