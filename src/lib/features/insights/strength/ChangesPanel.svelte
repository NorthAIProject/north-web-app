<!--
	What changed: the API's sentences on what moved between a month and the
	one before, biggest first, and its read of which stretches it compared.
	Each change is a fact with a direction, not a verdict: up and down share
	one neutral colour, so a fall in weight or in sets is not painted as bad.
	A month in which nothing moved shows the read alone.

	The month control is two links to ?month=, keeping the range; there is no
	next month once the current one is shown (the API refuses months that
	have not begun).
-->
<script lang="ts">
	import { page } from '$app/state';
	import ArrowDownRightIcon from '@lucide/svelte/icons/arrow-down-right';
	import ArrowUpRightIcon from '@lucide/svelte/icons/arrow-up-right';
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import DotIcon from '@lucide/svelte/icons/dot';
	import { Card, CardContent } from '#lib/components/ui/card/index.js';
	import { useI18n } from '#lib/i18n/index.js';
	import PanelError from './PanelError.svelte';
	import StatsSection from './StatsSection.svelte';
	import { changeIcon, familyKey, monthOf, monthSteps, type MonthlyChanges } from './changes.js';
	import { monthLabel } from './format.js';
	import { statsHref } from './links.js';

	let {
		changes,
		month
	}: {
		/** Null when the read failed. */
		changes: MonthlyChanges | null;
		/** The month asked for in the URL, if any: the control still works when the read failed. */
		month: string | null;
	} = $props();

	const i18n = useI18n();
	const shown = $derived(changes?.month ?? month ?? monthOf(new Date()));
	const steps = $derived(monthSteps(shown, new Date()));
	const items = $derived(changes?.items ?? []);
	const link =
		'inline-flex size-11 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-accent/60 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring';
</script>

<StatsSection
	id="stats-changes"
	testid="stats-changes"
	title={i18n.t('insights.changes.title')}
	desc={i18n.t('insights.changes.desc')}
>
	{#snippet controls()}
		<nav
			class="-mx-1 flex items-center gap-1"
			aria-label={i18n.t('insights.changes.nav')}
			data-testid="stats-month"
		>
			<a
				href={statsHref(page.url, { month: steps.prev })}
				class={link}
				aria-label={i18n.t('insights.changes.prev')}
				data-sveltekit-noscroll
				data-sveltekit-keepfocus
				data-testid="stats-month-prev"
			>
				<ChevronLeftIcon class="size-4" aria-hidden="true" />
			</a>
			<span
				class="min-w-36 text-center text-sm font-medium tabular-nums"
				aria-live="polite"
				data-testid="stats-month-label"
				data-month={shown}>{monthLabel(i18n, shown)}</span
			>
			{#if steps.next}
				<a
					href={statsHref(page.url, { month: steps.next })}
					class={link}
					aria-label={i18n.t('insights.changes.next')}
					data-sveltekit-noscroll
					data-sveltekit-keepfocus
					data-testid="stats-month-next"
				>
					<ChevronRightIcon class="size-4" aria-hidden="true" />
				</a>
			{:else}
				<span
					class="{link} pointer-events-none opacity-40"
					role="link"
					aria-disabled="true"
					aria-label={i18n.t('insights.changes.next')}
					data-testid="stats-month-next"
				>
					<ChevronRightIcon class="size-4" aria-hidden="true" />
				</span>
			{/if}
		</nav>
	{/snippet}
	{#if !changes}
		<PanelError />
	{:else}
		<Card class="border-hairline bg-surface" data-state={changes.state}>
			<CardContent class="space-y-4">
				{#if items.length > 0}
					<ol class="divide-y divide-hairline" aria-label={i18n.t('insights.changes.list')}>
						{#each items as item, i (`${item.family}:${item.key}:${i}`)}
							{@const icon = changeIcon(item.direction)}
							<li
								class="flex items-start gap-3 py-3 first:pt-0"
								data-testid="stats-change"
								data-direction={item.direction}
								data-family={item.family}
							>
								<span
									class="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full border border-hairline text-muted-foreground"
									aria-hidden="true"
								>
									{#if icon === 'up'}
										<ArrowUpRightIcon class="size-3.5" />
									{:else if icon === 'down'}
										<ArrowDownRightIcon class="size-3.5" />
									{:else}
										<DotIcon class="size-3.5" />
									{/if}
								</span>
								<div class="min-w-0">
									<p class="text-sm leading-relaxed">{item.text}</p>
									<p class="mt-0.5 text-xs text-muted-foreground">
										{i18n.t(familyKey(item.family))}
									</p>
								</div>
							</li>
						{/each}
					</ol>
				{:else if changes.needs.length > 0}
					<ul class="space-y-1 text-sm text-muted-foreground" data-testid="stats-changes-needs">
						{#each changes.needs as need (need.code)}
							<li>{need.text}</li>
						{/each}
					</ul>
				{/if}
				<p class="text-sm leading-relaxed text-muted-foreground" data-testid="stats-changes-read">
					{changes.read}
				</p>
			</CardContent>
		</Card>
	{/if}
</StatsSection>
