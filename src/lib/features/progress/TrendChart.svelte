<!--
	One number over time: a band where the number is a range, a line where it is
	not. Real scans sit on it as diamonds, and a dashed rule marks where the
	number began to be worked out another way. Pointing at the plot reads out
	the nearest check; the table below carries every value for everyone else.
-->
<script lang="ts">
	import { useI18n } from '#lib/i18n/index.js';
	import { nearest, trend, type TrendMark, type TrendPoint } from './trend.js';
	import { dateOnly } from './view.js';

	let {
		points,
		marks = [],
		unit,
		text,
		markText = () => '',
		compact = false
	}: {
		points: TrendPoint[];
		marks?: TrendMark[];
		unit: string;
		/** A point's value in words. */
		text: (p: { low: number; high: number }) => string;
		markText?: (m: TrendMark) => string;
		/** The small one on the summary card: no axes, no table. */
		compact?: boolean;
	} = $props();
	const i18n = useI18n();

	const chart = $derived(trend(points, marks));
	const date = (ymd: string) => dateOnly(i18n.locale, ymd, '2 Jan 2006');

	type Reading = { x: number; date: string; text: string };
	const readings = $derived<Reading[]>(
		chart
			? [
					...chart.points.map((p) => ({ x: p.x, date: p.date, text: text(p) })),
					...chart.marks.map((m) => ({ x: m.x, date: m.date, text: markText(m) }))
				].sort((a, b) => b.date.localeCompare(a.date))
			: []
	);
	let over = $state<Reading | undefined>();

	function point(event: PointerEvent) {
		const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
		over = nearest(readings, ((event.clientX - box.left) / box.width) * 100);
	}
</script>

{#if chart}
	<div class="trend" data-testid="progress-trend" aria-hidden="true">
		{#if !compact}<p class="text-muted-foreground mb-2 w-9 text-right text-[11px]">{unit}</p>{/if}
		<div class={['relative', compact ? 'h-14' : 'h-56 pl-11']}>
			{#if !compact}
				{#each chart.yTicks as tick (tick.value)}
					<span class="text-muted-foreground absolute left-0 w-9 -translate-y-1/2 text-right text-[11px] tabular-nums" style:top="{tick.y}%"
						>{i18n.decimal(tick.value, Number.isInteger(tick.value) ? 0 : 1)}</span
					>
				{/each}
			{/if}
			<div class="relative h-full" role="presentation" onpointermove={compact ? undefined : point} onpointerleave={() => (over = undefined)}>
				<svg class="absolute inset-0 size-full overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none">
					{#if !compact}
						{#each chart.yTicks as tick (tick.value)}
							<line x1="0" x2="100" y1={tick.y} y2={tick.y} class="stroke-hairline" />
						{/each}
					{/if}
					<!-- By index: two checks on one day can give the same place twice. -->
					{#each chart.breaks as x, i (i)}
						<line x1={x} x2={x} y1="0" y2="100" class="stroke-muted-foreground" stroke-dasharray="3 3" data-testid="trend-break" />
					{/each}
					{#each chart.bands as d, i (i)}<path {d} class="fill-signal/25" />{/each}
					{#each chart.lines as d, i (i)}
						<path {d} class="stroke-signal" fill="none" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />
					{/each}
				</svg>
				{#if over}
					<div class="bg-muted-foreground/60 pointer-events-none absolute inset-y-0 w-px" style:left="{over.x}%"></div>
				{/if}
				{#each chart.points as p (p.id)}
					{#if p.yLow - p.yHigh > 0.5}
						<div
							class="bg-signal ring-card absolute w-1.5 -translate-x-1/2 rounded-full ring-2"
							style:left="{p.x}%"
							style:top="{p.yHigh}%"
							style:height="{p.yLow - p.yHigh}%"
						></div>
					{:else}
						<div class="bg-signal ring-card absolute size-2 -translate-1/2 rounded-full ring-2" style:left="{p.x}%" style:top="{p.yLow}%"></div>
					{/if}
				{/each}
				{#each chart.marks as m (m.id)}
					<div
						class="bg-foreground ring-card absolute size-2.5 -translate-1/2 rotate-45 ring-2"
						style:left="{m.x}%"
						style:top="{m.y}%"
						data-testid="trend-scan"
					></div>
				{/each}
				{#if over}
					<div
						class={[
							'bg-popover text-popover-foreground border-hairline pointer-events-none absolute top-1 z-10 rounded-md border px-2 py-1 text-xs whitespace-nowrap shadow-sm',
							over.x > 50 ? '-translate-x-[calc(100%+8px)]' : 'translate-x-2'
						]}
						style:left="{over.x}%"
						data-testid="trend-tooltip"
					>
						<span class="text-muted-foreground block">{date(over.date)}</span>
						<span class="font-medium tabular-nums">{over.text}</span>
					</div>
				{/if}
			</div>
		</div>
		{#if !compact}
			<div class="text-muted-foreground relative mt-2 ml-11 h-4 text-[11px] tabular-nums">
				{#each chart.xTicks as tick (tick.x)}
					<span
						class={['absolute whitespace-nowrap', tick.x === 50 && '-translate-x-1/2', tick.x === 100 && '-translate-x-full']}
						style:left="{tick.x}%">{date(tick.date)}</span
					>
				{/each}
			</div>
		{/if}
	</div>
	{#if !compact}
		{#if chart.breaks.length || chart.marks.length}
			<p class="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 text-xs">
				{#if chart.marks.length}
					<span class="flex items-center gap-1.5"><span class="bg-foreground size-2 rotate-45" aria-hidden="true"></span>{i18n.t('progress.trend.scan')}</span>
				{/if}
				{#if chart.breaks.length}
					<span class="flex items-center gap-1.5"
						><span class="border-muted-foreground h-3 border-l border-dashed" aria-hidden="true"></span>{i18n.t('progress.trend.break')}</span
					>
				{/if}
			</p>
		{/if}
		<details class="text-sm">
			<summary class="text-muted-foreground cursor-pointer text-xs underline-offset-4 hover:underline">{i18n.t('progress.trend.table')}</summary>
			<table class="mt-2 w-full text-left tabular-nums" data-testid="trend-table">
				<thead class="text-muted-foreground text-xs">
					<tr><th class="py-1 font-normal">{i18n.t('progress.date')}</th><th class="py-1 font-normal">{i18n.t('progress.trend.value')}</th></tr>
				</thead>
				<tbody>
					{#each readings as r, i (i)}
						<tr class="border-hairline border-t"><td class="py-1.5">{date(r.date)}</td><td class="py-1.5">{r.text}</td></tr>
					{/each}
				</tbody>
			</table>
		</details>
	{/if}
{/if}

<style>
	.trend :global(svg line),
	.trend :global(svg path) {
		vector-effect: non-scaling-stroke;
	}
</style>
