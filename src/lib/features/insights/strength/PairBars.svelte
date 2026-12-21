<!--
	Two sides of a balance (push and pull, upper and lower body), loaded on
	demand: a bar each on one scale, with its count written beside it. The
	sides share a colour and differ in fill, so neither reads as the right
	one; the ratio is in the panel's sentence.
-->
<script lang="ts">
	import { pct, type BalancePair } from './balance.js';

	let { pair }: { pair: BalancePair } = $props();

	const scale = $derived(Math.max(1, pair.a.sets, pair.b.sets));
</script>

<div class="space-y-1.5" aria-hidden="true">
	{#each [pair.a, pair.b] as side, i (side.key)}
		<div
			class="grid grid-cols-[6.5rem_minmax(0,1fr)_2.5rem] items-center gap-2"
			data-side={side.key}
		>
			<span class="truncate text-sm">{side.label}</span>
			<span class="relative block h-4 rounded-sm bg-muted/50">
				<span
					class="absolute inset-y-0 left-0 rounded-sm {i === 0
						? 'bg-[var(--north-sport-strength)]'
						: 'border-2 border-[var(--north-sport-strength)] bg-[var(--north-sport-strength)]/25'}"
					style="width: {pct(side.sets, scale)}%"
				></span>
			</span>
			<span class="text-right text-sm font-medium tabular-nums">{side.sets}</span>
		</div>
	{/each}
</div>
