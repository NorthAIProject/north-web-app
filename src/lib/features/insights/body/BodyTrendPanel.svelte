<!--
	Body weight under its day-to-day noise, and girths from progress checks
	(GET /training-stats/body). BodyPanels loads this panel, charts and all,
	on demand, so it adds nothing to the body route's first load.

	The body page's range offers today and yesterday, which this endpoint reads
	as its default window, so the panel names the window the API answered for.
	Not drawn as a chart: needs_data (the read says why) and windows with
	fewer than two weigh-ins.
-->
<script lang="ts">
	import {
		Card,
		CardContent,
		CardDescription,
		CardHeader,
		CardTitle
	} from '#lib/components/ui/card/index.js';
	import { useI18n } from '#lib/i18n/index.js';
	import { formatMass } from '#lib/units.js';
	import PanelEmpty from '../PanelEmpty.svelte';
	import BodyTrendChart from './BodyTrendChart.svelte';
	import { drawable, isReady } from '../strength/links.js';
	import { girthSummary, rateText, type BodyStats } from './trend.js';

	let { stats }: { stats: BodyStats | null } = $props();

	const i18n = useI18n();

	const weight = $derived(stats?.weight);
	const units = $derived(stats?.units ?? 'metric');
	const latestTrend = $derived(weight?.trend.at(-1));
	const rate = $derived(weight ? rateText(i18n, weight, units) : null);
	const ready = $derived(weight ? isReady(weight.state) : false);
	const windowLabel = $derived(
		stats && i18n.has(`range.${stats.range}`) ? i18n.t(`range.${stats.range}`) : ''
	);
</script>

<section class="grid gap-4 lg:grid-cols-3" data-testid="insights-body-trend">
	<Card class="border-hairline bg-surface lg:col-span-2">
		<CardHeader>
			<CardTitle>{i18n.t('insights.body.trend')}</CardTitle>
			<CardDescription>
				{i18n.t('insights.body.trend.desc')}
				{#if windowLabel}<span class="whitespace-nowrap">· {windowLabel}</span>{/if}
			</CardDescription>
		</CardHeader>
		<CardContent>
			{#if !stats || !weight}
				<PanelEmpty message={i18n.t('insights.body.trend.error')} />
			{:else if weight.raw.length === 0}
				<PanelEmpty message={i18n.t('insights.body.trend.empty')} />
			{:else}
				<div class="flex flex-wrap items-baseline gap-x-4 gap-y-1">
					{#if latestTrend}
						<p class="text-sm">
							<span class="text-muted-foreground">{i18n.t('insights.body.trend.now')}</span>
							<span class="ml-1 text-xl font-medium tabular-nums" data-testid="body-trend-latest"
								>{formatMass(i18n, latestTrend.kg, units)}</span
							>
						</p>
					{/if}
					{#if rate}
						<p class="text-sm font-medium tabular-nums" data-testid="body-trend-rate">{rate}</p>
					{/if}
				</div>
				{#if ready && drawable(weight.raw)}
					<div class="mt-3">
						<BodyTrendChart kind="weight" {weight} {units} />
					</div>
					<p class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
						<span class="flex items-center gap-1.5"
							><span class="inline-block size-2 rounded-full bg-signal/55" aria-hidden="true"
							></span>{i18n.t('insights.body.trend.legend.raw')}</span
						>
						<span class="flex items-center gap-1.5"
							><span class="inline-block h-0.5 w-4 rounded-full bg-signal" aria-hidden="true"
							></span>{i18n.t('insights.body.trend.legend.trend')}</span
						>
					</p>
				{:else if !ready && weight.needs.length > 0}
					<div
						class="mt-3 rounded-lg border border-dashed border-hairline p-3"
						data-testid="body-trend-needs"
					>
						<p class="text-sm font-medium">{i18n.t('insights.strength.needs')}</p>
						<ul class="mt-1 space-y-0.5 text-sm text-muted-foreground">
							{#each weight.needs as need (need.code + need.text)}
								<li>{need.text}</li>
							{/each}
						</ul>
					</div>
				{/if}
				{#if weight.read}
					<p class="mt-3 text-sm leading-relaxed" data-testid="body-trend-read">{weight.read}</p>
				{/if}
			{/if}
		</CardContent>
	</Card>
	<Card class="border-hairline bg-surface">
		<CardHeader>
			<CardTitle>{i18n.t('insights.body.measurements')}</CardTitle>
			<CardDescription>{i18n.t('insights.body.measurements.desc')}</CardDescription>
		</CardHeader>
		<CardContent>
			{#if !stats || stats.measurements.length === 0}
				<PanelEmpty message={i18n.t('insights.body.measurements.empty')} />
			{:else}
				<ul
					class="grid grid-cols-2 gap-3 lg:grid-cols-1 xl:grid-cols-2"
					data-testid="body-measurements"
				>
					{#each stats.measurements as girth (girth.key)}
						{@const summary = girthSummary(i18n, girth, units)}
						<li class="rounded-lg border border-hairline p-3">
							<p class="text-xs text-muted-foreground">{girth.label}</p>
							<p class="text-base font-medium tabular-nums">{summary.latest}</p>
							{#if summary.change}
								<p class="text-xs text-muted-foreground tabular-nums">{summary.change}</p>
							{:else}
								<p class="text-xs text-muted-foreground">
									{i18n.t('insights.body.measurements.one')}
								</p>
							{/if}
							{#if drawable(girth.points)}
								<div class="mt-2">
									<BodyTrendChart kind="girth" {girth} {units} />
								</div>
							{/if}
						</li>
					{/each}
				</ul>
			{/if}
		</CardContent>
	</Card>
</section>
