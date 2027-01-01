<!--
	A body fat range on a fixed scale, so the same range always sits in the same
	place, with a tick where the tape alone put it. The sentence under it
	carries every number, so the drawing is hidden from assistive tech.
-->
<script lang="ts">
	import { useI18n } from '#lib/i18n/index.js';
	import { percentRange } from './view.js';

	let { low, high, tape, differs = false }: { low: number; high: number; tape?: number; differs?: boolean } = $props();
	const i18n = useI18n();

	// Most people fit in 0 to 50; the scale only grows for a range that does not.
	const end = $derived(high > 50 ? 70 : 50);
	// The tape is rounded as the range is, so its tick is never outside a range that holds it.
	const whole = Math.round;
	const at = (v: number) => (v / end) * 100;
	const ticks = $derived(Array.from({ length: end / 10 + 1 }, (_, i) => i * 10));
</script>

<div aria-hidden="true" data-testid="fat-range">
	<div class="bg-secondary relative h-3 rounded-full">
		<div
			class={['absolute inset-y-0 rounded-full', differs ? 'bg-warning' : 'bg-signal']}
			style:left="{at(low)}%"
			style:width="{at(high - low)}%"
		></div>
		{#if tape != null}
			<div class="bg-foreground ring-card absolute -inset-y-1 w-0.5 -translate-x-1/2 ring-2" style:left="{at(whole(tape))}%"></div>
		{/if}
	</div>
	<div class="text-muted-foreground relative mt-2 h-4 text-[11px] tabular-nums">
		{#each ticks as tick, i (tick)}
			<span
				class={['absolute', i === 0 ? '' : i === ticks.length - 1 ? '-translate-x-full' : '-translate-x-1/2']}
				style:left="{at(tick)}%">{tick}%</span
			>
		{/each}
	</div>
</div>
<p class="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 text-xs">
	<span class="flex items-center gap-1.5">
		<span class={['h-2 w-4 rounded-full', differs ? 'bg-warning' : 'bg-signal']} aria-hidden="true"></span>
		{i18n.tf('progress.fat.legend.range', percentRange(i18n, { low, high }))}
	</span>
	{#if tape != null}
		<span class="flex items-center gap-1.5">
			<span class="bg-foreground h-3 w-0.5" aria-hidden="true"></span>
			{i18n.tf('progress.fat.legend.tape', `${i18n.decimal(whole(tape), 0)}%`)}
		</span>
	{/if}
</p>
