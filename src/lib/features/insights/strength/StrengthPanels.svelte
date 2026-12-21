<!--
	The training stats page's panels. Each metric family is one <section>
	with its own h2, stacked in this order; strength is the first. Training
	balance, plan against outcome and the monthly changes join as sections of
	their own when their endpoints ship.
-->
<script lang="ts">
	import { Card, CardContent } from '#lib/components/ui/card/index.js';
	import { useI18n } from '#lib/i18n/index.js';
	import PanelEmpty from '../PanelEmpty.svelte';
	import LiftCard from './LiftCard.svelte';
	import { dayLabel, type StrengthStats } from './view.js';

	let { strength, focus }: { strength: StrengthStats; focus?: string | null } = $props();

	const i18n = useI18n();
	// Plan changes are the person's, not a lift's: listed once here, and drawn
	// as a dashed tick on every line they fall inside.
	const revisions = $derived(strength.revisions ?? []);
</script>

<div class="space-y-10">
	<section class="space-y-4" aria-labelledby="stats-strength-title" data-testid="stats-strength">
		<div>
			<h2 id="stats-strength-title" class="text-base font-medium">
				{i18n.t('insights.strength.title')}
			</h2>
			<p class="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">
				{i18n.t('insights.strength.desc')}
			</p>
		</div>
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
							<span class="tabular-nums">{dayLabel(i18n, r.date)}</span> ·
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
	</section>
</div>
