<!--
	Weekly load, loaded on demand: working sets per week as bars, and the
	person's usual week as a line on the same axis. The running week's bar
	is hatched and labelled as this week, since it is not over. The line stops
	at the last finished week: the usual is a daily average, and read right
	after a session it jumps.
-->
<script lang="ts">
	import { useI18n } from '#lib/i18n/index.js';
	import { pct, type LoadWeek } from './balance.js';
	import { dayLabel } from './format.js';

	let { weekly, scale }: { weekly: LoadWeek[]; scale: number } = $props();

	const i18n = useI18n();
	const n = $derived(weekly.length);
	const cols = $derived(`grid-template-columns: repeat(${n}, minmax(0, 1fr))`);
	// The line joins each week's centre; x in column units, y in percent from the top.
	const points = $derived(
		weekly
			.map((w, i) => (i < n - 1 && w.baseline > 0 ? `${i + 0.5},${100 - pct(w.baseline, scale)}` : null))
			.filter(Boolean)
			.join(' ')
	);
	const hatch =
		'background-image: repeating-linear-gradient(135deg, var(--north-sport-strength) 0 2px, transparent 2px 5px)';
</script>

<div aria-hidden="true">
	<ul class="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
		<li class="flex items-center gap-1.5">
			<span class="inline-block size-3 rounded-sm bg-[var(--north-sport-strength)]/80"></span>
			{i18n.t('insights.balance.load.legend.sets')}
		</li>
		<li class="flex items-center gap-1.5">
			<span class="inline-block w-4 border-t-2 border-foreground/70"></span>
			{i18n.t('insights.balance.load.legend.baseline')}
		</li>
	</ul>
	<div class="relative h-28">
		<div class="grid h-full items-end gap-1.5" style={cols}>
			{#each weekly as w, i (w.weekStart)}
				<span
					class="block rounded-t-sm {i === n - 1
						? 'border border-[var(--north-sport-strength)]/70'
						: 'bg-[var(--north-sport-strength)]/80'}"
					style="height: {pct(w.sets, scale)}%; {i === n - 1 ? hatch : ''}"
					data-load-week={w.weekStart}
				></span>
			{/each}
		</div>
		{#if points}
			<svg
				class="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
				viewBox="0 0 {n} 100"
				preserveAspectRatio="none"
			>
				<polyline
					{points}
					fill="none"
					stroke="var(--foreground)"
					stroke-opacity="0.7"
					stroke-width="2"
					stroke-linejoin="round"
					vector-effect="non-scaling-stroke"
				/>
			</svg>
		{/if}
	</div>
	<div
		class="mt-1.5 grid gap-1.5 text-[11px] leading-tight text-muted-foreground tabular-nums"
		style={cols}
	>
		{#each weekly as w, i (w.weekStart)}
			{#if i === n - 1}
				<span class="justify-self-end text-right font-medium whitespace-nowrap text-foreground"
					>{i18n.t('insights.plan.thisweek')}</span
				>
			{:else}
				<span
					class="text-center whitespace-nowrap {i === n - 2
						? 'invisible'
						: (n - 1 - i) % 3 !== 0 || i > n - 4
							? 'max-sm:invisible'
							: ''}">{dayLabel(i18n, w.weekStart)}</span
				>
			{/if}
		{/each}
	</div>
</div>
