<!-- The latest check in short: its range, BMI, waist to height, and how the range has moved. -->
<script lang="ts">
	import PlusIcon from '@lucide/svelte/icons/plus';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { useI18n } from '#lib/i18n/index.js';
	import Confidence from './Confidence.svelte';
	import TrendChart from './TrendChart.svelte';
	import { compositionTiles, dateOnly, inPose, percentRange, trendPoints, type ApiCheck, type Units } from './view.js';

	let { checks, units }: { checks: ApiCheck[]; units: Units } = $props();
	const i18n = useI18n();

	const latest = $derived(checks.at(0));
	const fat = $derived(latest?.composition?.bodyFat);
	const tiles = $derived(
		latest?.composition ? compositionTiles(i18n, latest.composition, units).filter((t) => t.id === 'bmi' || t.id === 'whtr') : []
	);
	const points = $derived(trendPoints(checks.filter((c) => inPose(c, latest?.poseState === 'flexed' ? 'flexed' : 'relaxed')), 'fat', units));
</script>

<Card.Root data-testid="progress-summary">
	<Card.Header>
		<div class="flex flex-wrap items-start justify-between gap-2">
			<div class="space-y-1.5">
				<Card.Title>{latest ? i18n.t('progress.latest') : i18n.t('progress.first')}</Card.Title>
				<Card.Description>
					{latest ? dateOnly(i18n.locale, latest.measuredOn, 'Mon 2 Jan 2006') : i18n.t('progress.first.help')}
				</Card.Description>
			</div>
			{#if fat}<Confidence {fat} />{/if}
		</div>
	</Card.Header>
	<Card.Content class="space-y-5">
		{#if fat || tiles.length}
			<dl class="flex flex-wrap gap-x-8 gap-y-4">
				{#if fat}
					<div>
						<dt class="text-muted-foreground text-xs">{i18n.t('progress.fat.title')}</dt>
						<dd class="text-2xl font-medium tabular-nums" data-testid="summary-fat">{percentRange(i18n, fat)}</dd>
					</div>
				{/if}
				{#each tiles as t (t.id)}
					<div>
						<dt class="text-muted-foreground text-xs">{t.label}</dt>
						<dd class="text-2xl font-medium tabular-nums">{t.value}</dd>
					</div>
				{/each}
			</dl>
		{/if}
		{#if points.length > 1}
			<TrendChart {points} unit="%" text={(p) => percentRange(i18n, p)} compact />
		{/if}
		<div class="flex flex-wrap items-center gap-2">
			<Button href="/app/progress/new" data-testid="progress-new"><PlusIcon class="size-4" />{i18n.t('progress.new')}</Button>
			{#if latest}
				<Button href="/app/progress/{latest.id}" variant="outline" data-testid="progress-view-latest">{i18n.t('progress.latest.view')}</Button>
				<Button href="/app/progress/trends" variant="ghost" data-testid="progress-trends-link">{i18n.t('progress.trends')}</Button>
			{/if}
		</div>
	</Card.Content>
</Card.Root>
