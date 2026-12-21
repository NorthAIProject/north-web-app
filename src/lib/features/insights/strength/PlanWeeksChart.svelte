<!--
	The plan panel's weekly columns, loaded on demand. Each column is a week;
	each block a planned session, filled when done and hollow when not. The
	running week's open sessions are dashed (still to come) and the column is
	labelled as this week. A week with nothing planned keeps only a dashed
	floor, so it reads as empty rather than failed. Plan changes are dashed
	ticks at their day. Hue never carries meaning alone: fill, outline and
	dash do. The panel around it holds the text summary and the table.
-->
<script lang="ts">
	import { useI18n } from '#lib/i18n/index.js';
	import { dayLabel } from './format.js';
	import type { PlanWeekView } from './plan.js';

	let {
		weeks,
		scale,
		ticks
	}: {
		weeks: PlanWeekView[];
		scale: number;
		ticks: { at: number; kind: string; text: string; date: string }[];
	} = $props();

	const i18n = useI18n();
	const slots = $derived(Array.from({ length: scale }, (_, i) => i));
	const cols = $derived(`grid-template-columns: repeat(${weeks.length}, minmax(0, 1fr))`);

	function slotKind(w: PlanWeekView, i: number): 'done' | 'open' | 'pending' | 'none' {
		if (i < w.done) return 'done';
		if (i < w.planned) return w.running ? 'pending' : 'open';
		return 'none';
	}
</script>

<div aria-hidden="true">
	<ul class="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
		<li class="flex items-center gap-1.5">
			<span class="inline-block size-3 rounded-sm bg-[var(--north-sport-strength)]"></span>
			{i18n.t('insights.plan.legend.done')}
		</li>
		<li class="flex items-center gap-1.5">
			<span class="inline-block size-3 rounded-sm border-2 border-muted-foreground/60"></span>
			{i18n.t('insights.plan.legend.open')}
		</li>
		<li class="flex items-center gap-1.5">
			<span
				class="inline-block size-3 rounded-sm border-2 border-dashed border-[var(--north-sport-strength)]/90"
			></span>
			{i18n.t('insights.plan.legend.pending')}
		</li>
		<li class="flex items-center gap-1.5">
			<span class="inline-block w-3 border-t-2 border-dashed border-muted-foreground/60"></span>
			{i18n.t('insights.plan.legend.rest')}
		</li>
	</ul>

	<div class="relative">
		<div class="grid h-36 gap-1.5" style={cols}>
			{#each weeks as w (w.weekStart)}
				<div
					class="flex h-full flex-col-reverse gap-1 rounded-sm p-0.5 {w.running
						? 'bg-muted/60'
						: ''}"
					data-plan-week={w.weekStart}
					data-status={w.status}
				>
					{#if w.planned === 0 && w.done === 0}
						<span class="block border-t-2 border-dashed border-muted-foreground/50"></span>
					{:else}
						{#each slots as i (i)}
							{@const kind = slotKind(w, i)}
							<span
								class="block min-h-0 flex-1 rounded-sm {kind === 'done'
									? 'bg-[var(--north-sport-strength)]'
									: kind === 'open'
										? 'border-2 border-muted-foreground/60'
										: kind === 'pending'
											? 'border-2 border-dashed border-[var(--north-sport-strength)]/90'
											: 'invisible'}"
								data-slot={kind}
							></span>
						{/each}
					{/if}
				</div>
			{/each}
		</div>
		{#each ticks as t, i (i)}
			<span
				class="pointer-events-none absolute inset-y-0 border-l border-dashed border-foreground/50"
				style="left: {(t.at / weeks.length) * 100}%"
				data-plan-tick={t.kind}
			></span>
		{/each}
	</div>

	<div
		class="mt-1.5 grid gap-1.5 text-[11px] leading-tight text-muted-foreground tabular-nums"
		style={cols}
	>
		{#each weeks as w, i (w.weekStart)}
			{#if w.running}
				<span
					class="justify-self-end text-right font-medium whitespace-nowrap text-foreground"
					data-testid="stats-plan-running">{i18n.t('insights.plan.thisweek')}</span
				>
			{:else}
				<span
					class="text-center whitespace-nowrap {i === weeks.length - 2
						? 'invisible'
						: (weeks.length - 1 - i) % 3 !== 0 || i > weeks.length - 5
							? 'max-sm:invisible'
							: ''}">{dayLabel(i18n, w.weekStart)}</span
				>
			{/if}
		{/each}
	</div>
</div>
