<!--
	Sets per muscle for one week, loaded on demand: the plan's range as a
	pale band, the sets done as a bar through it, and the week before as a
	thin tick. Every row says its sets and where they sit against the range
	in words, so nothing rests on colour. One scale for all weeks (the
	panel's), so stepping weeks moves the bars, not the axis.
-->
<script lang="ts">
	import { useI18n } from '#lib/i18n/index.js';
	import { pct, type MuscleRow } from './balance.js';

	let {
		rows,
		scale,
		hasPlan,
		placeText
	}: {
		rows: MuscleRow[];
		scale: number;
		hasPlan: boolean;
		placeText: (r: MuscleRow) => string;
	} = $props();

	const i18n = useI18n();
	const sets = (n: number) => i18n.decimal(n, 1);
</script>

<div aria-hidden="true">
	<ul class="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
		<li class="flex items-center gap-1.5">
			<span class="inline-block h-2 w-4 rounded-full bg-[var(--north-sport-strength)]"></span>
			{i18n.t('insights.balance.legend.sets')}
		</li>
		{#if hasPlan}
			<li class="flex items-center gap-1.5">
				<span
					class="inline-block h-3 w-4 rounded-sm border border-dashed border-[var(--north-sport-strength)]/60 bg-[var(--north-sport-strength)]/15"
				></span>
				{i18n.t('insights.balance.legend.band')}
			</li>
		{/if}
		<li class="flex items-center gap-1.5">
			<span class="inline-block h-3 w-0.5 bg-foreground/70"></span>
			{i18n.t('insights.balance.legend.previous')}
		</li>
	</ul>
	<ul class="space-y-2.5">
		{#each rows as r (r.muscle)}
			<li
				class="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 sm:grid-cols-[7rem_minmax(0,1fr)_9rem]"
				data-muscle={r.muscle}
				data-place={r.place}
			>
				<span class="truncate text-sm">{r.label}</span>
				<span class="text-right text-xs text-muted-foreground tabular-nums sm:order-last">
					<span class="font-medium text-foreground">{sets(r.sets)}</span>
					{#if r.band}
						<span> / {sets(r.band.low)}–{sets(r.band.high)}</span>
					{/if}
					{#if placeText(r)}
						<span class="block">{placeText(r)}</span>
					{/if}
				</span>
				<span class="relative col-span-2 block h-5 rounded-sm bg-muted/50 sm:col-span-1">
					{#if r.band}
						<span
							class="absolute inset-y-0 rounded-sm border border-dashed border-[var(--north-sport-strength)]/60 bg-[var(--north-sport-strength)]/15"
							style="left: {pct(r.band.low, scale)}%; width: {pct(r.band.high, scale) -
								pct(r.band.low, scale)}%"
						></span>
					{/if}
					<span
						class="absolute top-1/2 left-0 h-2 -translate-y-1/2 rounded-full bg-[var(--north-sport-strength)]"
						style="width: {pct(r.sets, scale)}%"
					></span>
					<span
						class="absolute -inset-y-0.5 w-0.5 -translate-x-1/2 bg-foreground/70"
						style="left: {pct(r.previous, scale)}%"
					></span>
				</span>
			</li>
		{/each}
	</ul>
</div>
