<!-- A scanned plate's name, calories and macros, and that they are an estimate. -->
<script lang="ts">
	import { useI18n } from '#lib/i18n/index.js';
	import { provenanceKey } from './meal-scan.js';
	import { tf } from './numbers.js';
	import type { Macros } from './view.js';

	let { name, totals, confidence, notes = '' }: { name: string; totals: Macros; confidence: string; notes?: string } = $props();
	const i18n = useI18n();
</script>

<div class="space-y-1">
	<p class="text-[15px] leading-snug font-semibold">{name}</p>
	<p class="text-xl tabular-nums">{tf(i18n, 'nutrition.scan.kcal', totals.calories)}</p>
	<p class="text-muted-foreground text-sm tabular-nums">
		{tf(i18n, 'nutrition.scan.macros', totals.proteinG, totals.carbG, totals.fatG)}
	</p>
	<p class="text-muted-foreground text-xs">{i18n.t(provenanceKey(confidence))}{#if notes}. {notes}{/if}</p>
</div>
