<!--
	"What would I weigh at": the same lean mass with a different share of fat.
	It starts at the middle of the person's own range, so it never opens on a
	goal the app picked for them.
-->
<script lang="ts">
	import { Label } from '#lib/components/ui/label/index.js';
	import { Slider } from '#lib/components/ui/slider/index.js';
	import { useI18n } from '#lib/i18n/index.js';
	import { weightAt } from './bodycomp.js';
	import { massRange, type Composition, type Units } from './view.js';

	let { composition, units }: { composition: Composition; units: Units } = $props();
	const i18n = useI18n();

	const bounds = $derived(composition.targetPct!);
	const lean = $derived(composition.leanKg!);
	const fat = $derived(composition.bodyFat!);
	const start = $derived(Math.round((fat.low + fat.high) / 2));
	// Someone outside the usual bounds still starts where they are.
	const low = $derived(Math.min(bounds.low, start));
	const high = $derived(Math.max(bounds.high, start));
	let moved = $state<number | undefined>();
	const pct = $derived(moved ?? start);
	const weight = $derived(massRange(i18n, weightAt(lean, pct), units));
</script>

<section class="space-y-3" data-testid="target-slider">
	<div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
		<Label for="target-pct">{i18n.tf('progress.target.at', `${pct}%`)}</Label>
		<output class="font-medium tabular-nums" for="target-pct" data-testid="target-weight">{weight}</output>
	</div>
	<Slider
		id="target-pct"
		type="single"
		min={low}
		max={high}
		step={1}
		value={pct}
		onValueChange={(v: number) => (moved = v)}
	/>
	<div class="text-muted-foreground flex justify-between text-xs tabular-nums" aria-hidden="true">
		<span>{low}%</span><span>{high}%</span>
	</div>
	<p class="text-muted-foreground text-xs">
		{#if pct <= bounds.low + 2}{i18n.t('progress.target.low')}{:else}{i18n.t('progress.target.note')}{/if}
	</p>
</section>
