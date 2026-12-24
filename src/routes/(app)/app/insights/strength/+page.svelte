<script lang="ts">
	import { page } from '$app/state';
	import { useI18n } from '#lib/i18n/index.js';
	import InsightsPage from '#lib/features/insights/InsightsPage.svelte';
	import { sectionTitle } from '#lib/features/insights/sections.js';
	import ChangesPanel from '#lib/features/insights/strength/ChangesPanel.svelte';
	import PlanPanel from '#lib/features/insights/strength/PlanPanel.svelte';
	import StrengthPanels from '#lib/features/insights/strength/StrengthPanels.svelte';
	import { statsHref } from '#lib/features/insights/strength/links.js';
	import { statsRangeView } from '#lib/features/insights/strength/view.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const i18n = useI18n();
	// The API answers with the window it read; the tabs follow that, not the
	// URL, unless the read failed.
	const range = $derived(statsRangeView(i18n, data.strength?.range ?? data.range ?? undefined));
	const rangeHref = (key: string) => statsHref(page.url, { range: key });
	// Balance is last on the page and the largest panel: loaded after the rest.
	const loadBalance = () => import('#lib/features/insights/strength/BalancePanel.svelte');
</script>

<!--
	Four questions, in the order a person asks them: what changed, did I do
	the plan, is it working, where did the work go. Each reads its own weeks,
	so the range selector sits with the one section it controls.
-->
<InsightsPage
	title={sectionTitle(i18n, 'strength')}
	active="strength"
	intro={i18n.t('insights.strength.intro')}
>
	<div class="space-y-12">
		<ChangesPanel changes={data.changes} month={data.month} />
		<PlanPanel plan={data.plan} />
		<StrengthPanels strength={data.strength} focus={data.focus} {range} hrefFor={rangeHref} />
		{#await loadBalance()}
			<div
				class="h-96 w-full rounded-lg border border-hairline bg-surface"
				aria-hidden="true"
			></div>
		{:then { default: BalancePanel }}
			<BalancePanel balance={data.balance} />
		{/await}
	</div>
</InsightsPage>
