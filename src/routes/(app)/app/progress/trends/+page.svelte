<script lang="ts">
	import { pageTitle } from '#lib/brand.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as ToggleGroup from '#lib/components/ui/toggle-group/index.js';
	import BackLink from '#lib/features/progress/BackLink.svelte';
	import Scans from '#lib/features/progress/Scans.svelte';
	import TrendChart from '#lib/features/progress/TrendChart.svelte';
	import { inPose, localToday, metrics, metricUnit, pointText, trendPoints, type Metric } from '#lib/features/progress/view.js';
	import { useI18n } from '#lib/i18n/index.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const i18n = useI18n();

	let metric = $state<Metric>('fat');
	let pose = $state<'relaxed' | 'flexed'>('relaxed');

	const flexed = $derived(data.checks.filter((c) => inPose(c, 'flexed')).length);
	// Only the photo readings depend on the pose; a tape and a scale do not.
	const byPose = $derived(metric === 'fat' || metric === 'lean');
	const points = $derived(trendPoints(byPose ? data.checks.filter((c) => inPose(c, pose)) : data.checks, metric, data.units));
	const marks = $derived(metric === 'fat' ? data.scans.map((s) => ({ id: s.id, date: s.scannedOn, value: s.bodyFatPct })) : []);
	const scanText = (v: number) => `${i18n.decimal(v, 1)}%, ${i18n.t('progress.trend.scan')}`;
</script>

<svelte:head><title>{pageTitle(i18n.t('progress.trends'))}</title></svelte:head>

<div class="mx-auto w-full max-w-3xl space-y-8 p-6 md:p-8" data-testid="progress-trends">
	<header class="flex flex-wrap items-end justify-between gap-3">
		<div class="space-y-2">
			<BackLink />
			<h1 class="text-2xl font-medium tracking-tight">{i18n.t('progress.trends')}</h1>
		</div>
		<Button href="/app/progress/new" variant="outline" size="sm">{i18n.t('progress.new')}</Button>
	</header>

	<section class="space-y-4">
		<div class="flex flex-wrap gap-3">
			<ToggleGroup.Root
				type="single"
				variant="outline"
				spacing={1}
				class="flex-wrap"
				value={metric}
				onValueChange={(v: string) => {
					if (v) metric = v as Metric;
				}}
				aria-label={i18n.t('progress.trend.metric')}
			>
				{#each metrics as m (m)}
					<ToggleGroup.Item value={m} class="min-h-11 px-3 sm:min-h-9" data-testid="metric-{m}">{i18n.t(`progress.trend.${m}`)}</ToggleGroup.Item>
				{/each}
			</ToggleGroup.Root>
			{#if byPose && flexed > 0}
				<ToggleGroup.Root
					type="single"
					variant="outline"
					value={pose}
					onValueChange={(v: string) => {
						if (v) pose = v as typeof pose;
					}}
					aria-label={i18n.t('progress.posestate')}
				>
					<ToggleGroup.Item value="relaxed" class="min-h-11 px-3 sm:min-h-9">{i18n.t('progress.posestate.relaxed')}</ToggleGroup.Item>
					<ToggleGroup.Item value="flexed" class="min-h-11 px-3 sm:min-h-9" data-testid="trend-flexed">{i18n.t('progress.posestate.flexed')}</ToggleGroup.Item>
				</ToggleGroup.Root>
			{/if}
		</div>

		{#if points.length || marks.length}
			<TrendChart {points} {marks} unit={metricUnit(metric, data.units)} text={(p) => pointText(i18n, p, metric, data.units)} markText={(m) => scanText(m.value)} />
		{:else}
			<p class="text-muted-foreground border-hairline rounded-md border border-dashed p-6 text-sm" data-testid="trend-empty">{i18n.t('progress.trend.empty')}</p>
		{/if}
		{#if byPose && flexed > 0}<p class="text-muted-foreground text-sm">{i18n.t('progress.trend.pose')}</p>{/if}
	</section>

	<Scans scans={data.scans} today={localToday(data.user.timezone)} values={form?.values} errors={form?.errors ?? {}} />
	<p class="text-muted-foreground text-xs">{i18n.t('progress.wellness')}</p>
</div>
