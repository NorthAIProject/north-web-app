<!--
	One lift on the training stats page: its estimated max by training day
	with the record days marked, Horizon's read of where it is (the same
	classifier, so a lift reads the same on both pages), sessions since its
	last record, the API's one-sentence read, and its rep records on demand.

	A lift with too little history says what is missing instead of drawing a
	thin chart; so does a ready lift whose window holds fewer than two days.
	One with a long history but too few recent sessions for a state keeps its
	line, and the read says what the state still needs.
-->
<script lang="ts">
	import { Card, CardContent, CardHeader, CardTitle } from '#lib/components/ui/card/index.js';
	import { SpecChart } from '#lib/components/ui/chart/index.js';
	import { useI18n } from '#lib/i18n/index.js';
	import { formatMass } from '#lib/units.js';
	import RepRecords from './RepRecords.svelte';
	import StatusChip from './StatusChip.svelte';
	import {
		dayLabel,
		horizonLiftHref,
		isReady,
		latestPoint,
		liftAnchor,
		liftChart,
		showsLine,
		sinceRecordText,
		type Revision,
		type StatsLift
	} from './view.js';

	let {
		lift,
		units,
		revisions = [],
		focused = false
	}: { lift: StatsLift; units: string; revisions?: Revision[]; focused?: boolean } = $props();

	const i18n = useI18n();
	const ready = $derived(isReady(lift.state));
	const latest = $derived(latestPoint(lift));
	const chart = $derived(
		showsLine(lift.state, lift.points) ? liftChart(i18n, lift, units, revisions) : null
	);
</script>

<Card
	id={liftAnchor(lift.key)}
	class="scroll-mt-6 border-hairline bg-surface"
	data-testid="stats-lift"
	data-state={lift.state}
	data-lift={lift.key}
>
	<CardHeader>
		<div class="flex flex-wrap items-start justify-between gap-2">
			<CardTitle level={3} class="text-base">{lift.name}</CardTitle>
			<StatusChip status={lift.status} text={lift.statusText} />
		</div>
	</CardHeader>
	<CardContent>
		{#if ready || chart}
			<div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
				{#if latest}
					<p class="text-sm">
						<span class="text-muted-foreground">{i18n.t('insights.lifting.col.e1rm')}</span>
						<span class="ml-1 text-xl font-medium tabular-nums" data-testid="stats-lift-latest"
							>{formatMass(i18n, latest.e1rmKg, units)}</span
						>
						<span class="ml-1 text-xs text-muted-foreground"
							>{i18n.tf('insights.strength.latest.on', dayLabel(i18n, latest.date))}</span
						>
					</p>
				{/if}
				<p class="text-xs text-muted-foreground" data-testid="stats-lift-since">
					{sinceRecordText(i18n, lift.exposuresSincePr)}
				</p>
			</div>
			{#if chart}
				<div class="mt-3">
					<SpecChart {...chart} />
				</div>
				<p class="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
					<span
						class="inline-block size-2.5 rounded-full bg-success ring-2 ring-background"
						aria-hidden="true"
					></span>
					{i18n.t('insights.strength.legend.record')}
				</p>
			{:else}
				<p class="mt-3 text-sm text-muted-foreground" data-testid="stats-lift-thin">
					{i18n.t('insights.strength.thin')}
				</p>
			{/if}
		{:else}
			<div
				class="rounded-lg border border-dashed border-hairline p-3"
				data-testid="stats-lift-needs"
			>
				<p class="text-sm font-medium">{i18n.t('insights.strength.needs')}</p>
				{#if lift.needs.length > 0}
					<ul class="mt-1 space-y-0.5 text-sm text-muted-foreground">
						{#each lift.needs as need (need.code + need.text)}
							<li>{need.text}</li>
						{/each}
					</ul>
				{/if}
			</div>
		{/if}
		{#if lift.read}
			<p class="mt-3 text-sm leading-relaxed" data-testid="stats-lift-read">{lift.read}</p>
		{/if}
		<p class="mt-2">
			<a
				href={horizonLiftHref(lift.key)}
				class="inline-flex min-h-6 items-center rounded-sm text-sm text-signal-text underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:min-h-11"
				data-testid="stats-lift-horizon">{i18n.t('insights.strength.horizon')}</a
			>
		</p>
		<RepRecords liftKey={lift.key} {units} open={focused} />
	</CardContent>
</Card>
