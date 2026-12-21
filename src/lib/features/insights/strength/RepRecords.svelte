<!--
	A lift's heaviest set at each rep count, 1 to 12, over everything logged
	(GET /training-stats/strength/{key}/rep-records). Fetched only when the
	disclosure is first opened, then cached by TanStack Query: eight lifts
	would otherwise cost eight reads nobody asked for. A lift with no loaded
	set of twelve reps or fewer, or one the API no longer knows (404), shows
	the empty line, not an error.
-->
<script lang="ts">
	import { createQuery } from '@tanstack/svelte-query';
	import { browserApi } from '#lib/api/client.js';
	import { isApiError } from '#lib/api/errors.js';
	import { useI18n } from '#lib/i18n/index.js';
	import { massFromKg, massUnit } from '#lib/units.js';
	import { fullDayLabel, type RepRecords } from './view.js';

	let {
		liftKey,
		units,
		open = false
	}: { liftKey: string; units: string; open?: boolean } = $props();

	const i18n = useI18n();
	// Opened once is enough: closing it again keeps what was read.
	let toggled = $state(false);
	const expanded = $derived(open || toggled);

	const query = createQuery(() => ({
		queryKey: ['training-stats', 'rep-records', liftKey],
		queryFn: async ({ signal }): Promise<RepRecords['rows']> => {
			try {
				const { data } = await browserApi().GET('/training-stats/strength/{key}/rep-records', {
					params: { path: { key: liftKey } },
					signal
				});
				return data?.rows ?? [];
			} catch (err) {
				if (isApiError(err) && err.status === 404) return [];
				throw err;
			}
		},
		enabled: expanded,
		staleTime: 5 * 60_000
	}));

	const unit = $derived(massUnit(units));
</script>

<details
	class="group mt-4 border-t border-hairline pt-3"
	{open}
	ontoggle={(e) => {
		if ((e.currentTarget as HTMLDetailsElement).open) toggled = true;
	}}
	data-testid="stats-rep-records"
>
	<summary
		class="flex min-h-11 cursor-pointer items-center rounded-sm text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
	>
		{i18n.t('insights.strength.records.toggle')}
	</summary>
	<div class="pt-2" aria-live="polite">
		{#if query.isPending}
			<p class="text-sm text-muted-foreground">{i18n.t('insights.strength.records.loading')}</p>
		{:else if query.isError}
			<p class="text-sm text-muted-foreground">{i18n.t('insights.strength.records.error')}</p>
		{:else if query.data.length === 0}
			<p class="text-sm text-muted-foreground">{i18n.t('insights.strength.records.empty')}</p>
		{:else}
			<table class="w-full text-left text-sm tabular-nums">
				<caption class="mb-2 text-left text-xs text-muted-foreground">
					{i18n.t('insights.strength.records.caption')}
				</caption>
				<thead class="text-xs text-muted-foreground">
					<tr>
						<th scope="col" class="py-1 font-normal">{i18n.t('insights.strength.records.reps')}</th>
						<th scope="col" class="py-1 text-right font-normal">
							{i18n.tf('insights.strength.records.weight', unit)}
						</th>
						<th scope="col" class="py-1 text-right font-normal"
							>{i18n.t('insights.strength.records.date')}</th
						>
					</tr>
				</thead>
				<tbody class="divide-y divide-hairline">
					{#each query.data as row (row.reps)}
						<tr>
							<th scope="row" class="py-1.5 font-normal">{row.reps}</th>
							<td class="py-1.5 text-right font-medium"
								>{i18n.decimal(massFromKg(row.weightKg, units), 1)}</td
							>
							<td class="py-1.5 text-right text-muted-foreground">{fullDayLabel(i18n, row.date)}</td
							>
						</tr>
					{/each}
				</tbody>
			</table>
		{/if}
	</div>
</details>
