<!--
	Did I do the plan: planned against finished sessions for each of the last
	twelve weeks, led by how many weeks were on target. A week with nothing
	planned is drawn empty, never as a miss; the running week is drawn as
	unfinished and labelled so; a session not done is a hollow block, never
	red. No streaks. Without a plan, a calm line and a link to the plans.
-->
<script lang="ts">
	import { Card, CardContent } from '#lib/components/ui/card/index.js';
	import { useI18n } from '#lib/i18n/index.js';
	import PanelEmpty from '../PanelEmpty.svelte';
	import PanelError from './PanelError.svelte';
	import StatsSection from './StatsSection.svelte';
	import { dayLabel, fullDayLabel } from './format.js';
	import {
		planScale,
		planState,
		planWeeks,
		weekPosition,
		type PlanStats,
		type PlanWeekView
	} from './plan.js';

	let { plan }: { plan: PlanStats | null } = $props();

	const i18n = useI18n();
	const state = $derived(plan ? planState(plan) : null);
	const weeks = $derived(plan ? planWeeks(plan.weeks) : []);
	const scale = $derived(planScale(weeks));
	const ticks = $derived(
		(plan?.revisions ?? []).flatMap((r) => {
			const at = weekPosition(weeks, r.date);
			return at === null ? [] : [{ ...r, at }];
		})
	);
	const loadChart = () => import('./PlanWeeksChart.svelte');

	function statusText(w: PlanWeekView): string {
		switch (w.status) {
			case 'running':
				return i18n.tf('insights.plan.status.running', w.done, w.planned);
			case 'rest':
				return i18n.t('insights.plan.status.rest');
			case 'on':
				return i18n.t('insights.plan.status.on');
			default:
				return i18n.tf('insights.plan.status.short', w.done, w.planned);
		}
	}

	const summary = $derived(
		plan
			? [
					i18n.t('insights.plan.chart.title'),
					plan.read,
					ticks.length > 0
						? i18n.tf(
								'insights.strength.chart.revisions',
								ticks.map((t) => `${t.text} (${dayLabel(i18n, t.date)})`).join('; ')
							)
						: ''
				]
					.filter(Boolean)
					.join(' ')
			: ''
	);
</script>

<StatsSection
	id="stats-plan"
	testid="stats-plan"
	title={i18n.t('insights.plan.title')}
	desc={i18n.t('insights.plan.desc')}
>
	{#if !plan}
		<PanelError />
	{:else if state === 'none'}
		<Card class="border-hairline bg-surface" data-state="none">
			<CardContent>
				<PanelEmpty
					message={i18n.t('insights.plan.empty')}
					cta={i18n.t('insights.plan.cta')}
					href="/app/training/plans"
				/>
			</CardContent>
		</Card>
	{:else}
		<Card class="border-hairline bg-surface" data-state={state}>
			<CardContent class="space-y-5">
				{#if state === 'ready'}
					<div class="flex flex-wrap items-baseline gap-x-6 gap-y-1">
						<p
							class="text-2xl font-medium tracking-tight tabular-nums"
							data-testid="stats-plan-headline"
						>
							{i18n.tf('insights.plan.headline', plan.weeksOnTarget, plan.weeksCounted)}
						</p>
						<p class="text-sm text-muted-foreground tabular-nums" data-testid="stats-plan-rates">
							{#if plan.sessionsPct !== null}
								{i18n.tf('insights.plan.sessions', plan.sessionsPct)}
							{/if}
							{#if plan.sessionsPct !== null && plan.setsPct !== null}
								·
							{/if}
							{#if plan.setsPct !== null}
								{i18n.tf('insights.plan.sets', plan.setsPct)}
							{/if}
						</p>
					</div>
				{:else}
					<ul class="space-y-1 text-sm text-muted-foreground" data-testid="stats-plan-needs">
						{#each plan.needs as need (need.code)}
							<li>{need.text}</li>
						{/each}
					</ul>
				{/if}

				{#if weeks.length > 0}
					<figure>
						<div role="img" aria-label={summary} data-testid="stats-plan-chart">
							{#await loadChart()}
								<div class="h-44 w-full" aria-hidden="true"></div>
							{:then { default: PlanWeeksChart }}
								<PlanWeeksChart {weeks} {scale} {ticks} />
							{/await}
						</div>
						<div class="sr-only">
							<table>
								<caption>{i18n.t('insights.plan.chart.title')}</caption>
								<thead>
									<tr>
										<th scope="col">{i18n.t('insights.plan.table.week')}</th>
										<th scope="col">{i18n.t('insights.plan.table.planned')}</th>
										<th scope="col">{i18n.t('insights.plan.table.done')}</th>
										<th scope="col">{i18n.t('insights.plan.table.sets')}</th>
										<th scope="col">{i18n.t('insights.plan.table.status')}</th>
									</tr>
								</thead>
								<tbody>
									{#each weeks as w (w.weekStart)}
										<tr>
											<th scope="row">{fullDayLabel(i18n, w.weekStart)}</th>
											<td>{w.planned}</td>
											<td>{w.done}</td>
											<td>{w.setsDone} / {w.setsPrescribed}</td>
											<td>{statusText(w)}</td>
										</tr>
									{/each}
								</tbody>
							</table>
						</div>
					</figure>
				{/if}

				{#if ticks.length > 0}
					<div class="text-sm text-muted-foreground" data-testid="stats-plan-revisions">
						<p class="flex items-center gap-2">
							<span
								class="inline-block h-3 border-l border-dashed border-current"
								aria-hidden="true"
							></span>
							{i18n.t('insights.plan.revisions')}
						</p>
						<ul class="mt-1 space-y-0.5">
							{#each ticks as t, i (i)}
								<li data-kind={t.kind}>
									<span class="tabular-nums">{dayLabel(i18n, t.date)}</span> ·
									<span class="text-foreground">{t.text}</span>
								</li>
							{/each}
						</ul>
					</div>
				{/if}

				<p class="text-sm leading-relaxed text-muted-foreground" data-testid="stats-plan-read">
					{plan.read}
				</p>
			</CardContent>
		</Card>
	{/if}
</StatsSection>
