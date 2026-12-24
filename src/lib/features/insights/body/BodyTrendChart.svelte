<!--
	The body trend panel's charts: kind picks the weight trend or one girth's
	small multiple.
-->
<script lang="ts">
	import { SpecChart } from '#lib/components/ui/chart/index.js';
	import { useI18n } from '#lib/i18n/index.js';
	import { girthChart, weightChart } from './trend-charts.js';
	import type { Girth, WeightStats } from './trend.js';

	let props:
		| { kind: 'weight'; weight: WeightStats; units: string }
		| { kind: 'girth'; girth: Girth; units: string } = $props();

	const i18n = useI18n();
	const spec = $derived(
		props.kind === 'weight'
			? weightChart(i18n, props.weight, props.units)
			: girthChart(i18n, props.girth, props.units)
	);
</script>

<SpecChart {...spec} />
