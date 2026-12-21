<!--
	Where did the work go, over the last eight weeks:
	- sets per muscle for one week, over the plan's range, with a tick for
	  the week before. It opens on the last finished week; the week control
	  steps through the others. A week without a plan draws no range.
	- push against pull and upper against lower body, over all the weeks.
	- weekly load: sets per week with the person's usual week as a line.
	Only the muscle bars follow the week control; the other blocks say which
	weeks they read.
-->
<script lang="ts">
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import { Card, CardContent, CardHeader, CardTitle } from '#lib/components/ui/card/index.js';
	import { useI18n } from '#lib/i18n/index.js';
	import PanelError from './PanelError.svelte';
	import StatsSection from './StatsSection.svelte';
	import {
		balanceScale,
		isRunningWeek,
		loadScale,
		muscleRows,
		positionKey,
		weekHasPlan,
		weekIndex,
		type BalanceStats,
		type MuscleRow
	} from './balance.js';
	import { dayLabel, fullDayLabel } from './format.js';

	let { balance }: { balance: BalanceStats | null } = $props();

	const i18n = useI18n();
	let chosen = $state<number | null>(null);
	const weeks = $derived(balance?.weeks ?? []);
	const index = $derived(weekIndex(weeks, chosen));
	const week = $derived(index >= 0 ? weeks[index] : undefined);
	const running = $derived(isRunningWeek(weeks, index));
	const rows = $derived(muscleRows(week));
	const hasPlan = $derived(week ? weekHasPlan(week) : false);
	const scale = $derived(balanceScale(weeks));
	const ready = $derived(balance?.state === 'ready');
	const load = $derived(balance?.load);
	const position = $derived(load && load.state === 'ready' ? positionKey(load.position) : null);
	const weekName = $derived(
		week
			? i18n.tf(
					running ? 'insights.balance.week.running' : 'insights.balance.week',
					dayLabel(i18n, week.weekStart)
				)
			: ''
	);

	const loadMuscles = () => import('./MuscleBands.svelte');
	const loadPairs = () => import('./PairBars.svelte');
	const loadLoad = () => import('./LoadBars.svelte');

	const sets = (n: number) => i18n.decimal(n, 1);
	function placeText(r: MuscleRow): string {
		if (!r.band) return hasPlan ? i18n.t('insights.balance.place.unplanned') : '';
		return i18n.t(`insights.balance.place.${r.place}`);
	}
	const step =
		'inline-flex size-11 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-accent/60 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40';
</script>

<StatsSection
	id="stats-balance"
	testid="stats-balance"
	title={i18n.t('insights.balance.title')}
	desc={i18n.t('insights.balance.desc')}
>
	{#if !balance}
		<PanelError />
	{:else if !ready}
		<Card class="border-hairline bg-surface" data-state={balance.state}>
			<CardContent class="space-y-2">
				<ul class="space-y-1 text-sm text-muted-foreground" data-testid="stats-balance-needs">
					{#each balance.needs as need (need.code)}
						<li>{need.text}</li>
					{/each}
				</ul>
				<p class="text-sm leading-relaxed text-muted-foreground">{balance.read}</p>
			</CardContent>
		</Card>
	{:else}
		<div class="grid gap-4 lg:grid-cols-5" data-state={balance.state}>
			<Card class="border-hairline bg-surface lg:col-span-3" data-testid="stats-muscles">
				<CardHeader>
					<div class="flex flex-wrap items-center justify-between gap-2">
						<CardTitle level={3} class="text-base"
							>{i18n.t('insights.balance.muscles.title')}</CardTitle
						>
						<div
							class="-mx-1 flex items-center gap-1"
							role="group"
							aria-label={i18n.t('insights.balance.week.nav')}
						>
							<button
								type="button"
								class={step}
								aria-label={i18n.t('insights.balance.week.prev')}
								disabled={index <= 0}
								onclick={() => (chosen = index - 1)}
								data-testid="stats-week-prev"
							>
								<ChevronLeftIcon class="size-4" aria-hidden="true" />
							</button>
							<span
								class="min-w-32 text-center text-sm tabular-nums"
								aria-live="polite"
								data-testid="stats-week-label"
								data-week={week?.weekStart}
								data-running={running}>{weekName}</span
							>
							<button
								type="button"
								class={step}
								aria-label={i18n.t('insights.balance.week.next')}
								disabled={index >= weeks.length - 1}
								onclick={() => (chosen = index + 1)}
								data-testid="stats-week-next"
							>
								<ChevronRightIcon class="size-4" aria-hidden="true" />
							</button>
						</div>
					</div>
				</CardHeader>
				<CardContent class="space-y-3">
					{#if !hasPlan}
						<p class="text-sm text-muted-foreground" data-testid="stats-balance-noplan">
							{i18n.t('insights.balance.noplan')}
						</p>
					{/if}
					{#if rows.length === 0}
						<p class="text-sm text-muted-foreground">{i18n.t('insights.balance.week.empty')}</p>
					{:else}
						<figure>
							<div
								role="img"
								aria-label={i18n.tf('insights.balance.muscles.summary', weekName)}
								data-testid="stats-muscles-chart"
							>
								{#await loadMuscles()}
									<div style="height: {rows.length * 2.75}rem" aria-hidden="true"></div>
								{:then { default: MuscleBands }}
									<MuscleBands {rows} {scale} {hasPlan} {placeText} />
								{/await}
							</div>
							<div class="sr-only">
								<table>
									<caption>{i18n.tf('insights.balance.muscles.summary', weekName)}</caption>
									<thead>
										<tr>
											<th scope="col">{i18n.t('insights.balance.table.muscle')}</th>
											<th scope="col">{i18n.t('insights.balance.table.sets')}</th>
											<th scope="col">{i18n.t('insights.balance.table.range')}</th>
											<th scope="col">{i18n.t('insights.balance.table.previous')}</th>
											<th scope="col">{i18n.t('insights.balance.table.place')}</th>
										</tr>
									</thead>
									<tbody>
										{#each rows as r (r.muscle)}
											<tr>
												<th scope="row">{r.label}</th>
												<td>{sets(r.sets)}</td>
												<td>{r.band ? `${sets(r.band.low)}–${sets(r.band.high)}` : '—'}</td>
												<td>{sets(r.previous)}</td>
												<td>{placeText(r) || '—'}</td>
											</tr>
										{/each}
									</tbody>
								</table>
							</div>
						</figure>
					{/if}
					<div class="border-t border-hairline pt-3 text-sm leading-relaxed">
						<p class="text-xs text-muted-foreground">{i18n.t('insights.balance.lastweek')}</p>
						<p class="mt-0.5 text-muted-foreground" data-testid="stats-balance-read">
							{balance.read}
						</p>
					</div>
				</CardContent>
			</Card>

			<div class="space-y-4 lg:col-span-2">
				<Card class="border-hairline bg-surface" data-testid="stats-pairs">
					<CardHeader>
						<CardTitle level={3} class="text-base"
							>{i18n.t('insights.balance.pairs.title')}</CardTitle
						>
						<p class="text-sm text-muted-foreground">
							{i18n.tf('insights.balance.pairs.desc', weeks.length)}
						</p>
					</CardHeader>
					<CardContent class="space-y-5">
						{#each balance.pairs as pair (pair.key)}
							<figure data-pair={pair.key}>
								<div role="img" aria-label={pair.read}>
									{#await loadPairs()}
										<div class="h-16" aria-hidden="true"></div>
									{:then { default: PairBars }}
										<PairBars {pair} />
									{/await}
								</div>
								<div class="sr-only">
									<table>
										<caption>{pair.read}</caption>
										<tbody>
											<tr><th scope="row">{pair.a.label}</th><td>{pair.a.sets}</td></tr>
											<tr><th scope="row">{pair.b.label}</th><td>{pair.b.sets}</td></tr>
										</tbody>
									</table>
								</div>
								<figcaption class="mt-2 text-xs leading-relaxed text-muted-foreground">
									{pair.read}
								</figcaption>
							</figure>
						{/each}
						{#if balance.unmappedSets > 0}
							<p class="text-xs leading-relaxed text-muted-foreground" data-testid="stats-unmapped">
								{balance.unmappedSets === 1
									? i18n.t('insights.balance.unmapped.one')
									: i18n.tf('insights.balance.unmapped.many', balance.unmappedSets)}
							</p>
						{/if}
					</CardContent>
				</Card>

				{#if load}
					<Card class="border-hairline bg-surface" data-testid="stats-load" data-state={load.state}>
						<CardHeader>
							<div class="flex flex-wrap items-baseline justify-between gap-2">
								<CardTitle level={3} class="text-base"
									>{i18n.t('insights.balance.load.title')}</CardTitle
								>
								{#if position}
									<span
										class="text-sm font-medium"
										data-testid="stats-load-position"
										data-position={load.position}>{i18n.t(position)}</span
									>
								{/if}
							</div>
							<p class="text-sm text-muted-foreground">{i18n.t('insights.balance.load.desc')}</p>
						</CardHeader>
						<CardContent class="space-y-3">
							{#if load.weekly.length > 0}
								<figure>
									<div
										role="img"
										aria-label={`${i18n.t('insights.balance.load.title')}. ${load.read}`}
									>
										{#await loadLoad()}
											<div class="h-32" aria-hidden="true"></div>
										{:then { default: LoadBars }}
											<LoadBars weekly={load.weekly} scale={loadScale(load.weekly)} />
										{/await}
									</div>
									<div class="sr-only">
										<table>
											<caption>{i18n.t('insights.balance.load.title')}</caption>
											<thead>
												<tr>
													<th scope="col">{i18n.t('insights.balance.table.week')}</th>
													<th scope="col">{i18n.t('insights.balance.load.legend.sets')}</th>
													<th scope="col">{i18n.t('insights.balance.load.legend.baseline')}</th>
												</tr>
											</thead>
											<tbody>
												{#each load.weekly as w (w.weekStart)}
													<tr>
														<th scope="row">{fullDayLabel(i18n, w.weekStart)}</th>
														<td>{w.sets}</td>
														<td>{sets(w.baseline)}</td>
													</tr>
												{/each}
											</tbody>
										</table>
									</div>
								</figure>
							{/if}
							{#if load.state !== 'ready'}
								<ul class="space-y-1 text-sm text-muted-foreground">
									{#each load.needs as need (need.code)}
										<li>{need.text}</li>
									{/each}
								</ul>
							{/if}
							<p
								class="text-sm leading-relaxed text-muted-foreground"
								data-testid="stats-load-read"
							>
								{load.read}
							</p>
						</CardContent>
					</Card>
				{/if}
			</div>
		</div>
	{/if}
</StatsSection>
