<!--
	Is it working: each lift's estimated max over the chosen period. This is
	the one section of the training stats page the range selector controls,
	so the selector sits in its heading rather than in the page's.
-->
<script lang="ts">
	import RangeTabs from '#lib/components/khepri/RangeTabs.svelte';
	import { Card, CardContent } from '#lib/components/ui/card/index.js';
	import { useI18n } from '#lib/i18n/index.js';
	import PanelEmpty from '../PanelEmpty.svelte';
	import type { RangeView } from '../types.js';
	import LiftCard from './LiftCard.svelte';
	import PanelError from './PanelError.svelte';
	import StatsSection from './StatsSection.svelte';
	import { dayLabel } from './format.js';
	import type { StrengthStats } from './view.js';

	let {
		strength,
		focus,
		range,
		hrefFor
	}: {
		/** Null when the read failed: the section says so and the page stands. */
		strength: StrengthStats | null;
		focus?: string | null;
		range: RangeView;
		hrefFor: (key: string) => string;
	} = $props();

	const i18n = useI18n();
	// Plan changes are the person's, not a lift's: listed once here, and drawn
	// as a dashed tick on every line they fall inside.
	const revisions = $derived(strength?.revisions ?? []);
</script>

<StatsSection
	id="stats-strength"
	testid="stats-strength"
	title={i18n.t('insights.strength.title')}
	desc={i18n.t('insights.strength.desc')}
>
	{#snippet controls()}
		<div class="flex flex-col gap-1 md:items-end" data-testid="stats-range">
			<RangeTabs
				label={i18n.t('insights.strength.range.label')}
				value={range.key}
				options={range.options}
				{hrefFor}
				class="-mx-1"
			/>
			<p class="text-xs text-muted-foreground">{i18n.t('insights.strength.range.note')}</p>
		</div>
	{/snippet}
	{#if !strength}
		<PanelError />
	{:else}
		{#if revisions.length > 0 && strength.lifts.length > 0}
			<div class="text-sm text-muted-foreground" data-testid="stats-revisions">
				<p class="flex items-center gap-2">
					<span class="inline-block h-3 border-l border-dashed border-current" aria-hidden="true"
					></span>
					{i18n.t('insights.strength.revisions.title')}
				</p>
				<ul class="mt-1 space-y-0.5">
					{#each revisions as r, i (i)}
						<li data-kind={r.kind}>
							<span class="mr-2 tabular-nums">{dayLabel(i18n, r.date)}</span>
							<span class="text-foreground">{r.text}</span>
						</li>
					{/each}
				</ul>
			</div>
		{/if}
		{#if strength.lifts.length === 0}
			<Card class="border-hairline bg-surface">
				<CardContent>
					<PanelEmpty
						message={i18n.t('insights.strength.empty')}
						cta={i18n.t('insights.lifting.cta')}
						href="/app/training"
					/>
				</CardContent>
			</Card>
		{:else}
			<div class="grid gap-4 lg:grid-cols-2">
				{#each strength.lifts as lift (lift.key)}
					<LiftCard {lift} units={strength.units} {revisions} focused={focus === lift.key} />
				{/each}
			</div>
		{/if}
	{/if}
</StatsSection>
