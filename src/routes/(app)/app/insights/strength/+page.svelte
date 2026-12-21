<script lang="ts">
	import { useI18n } from '#lib/i18n/index.js';
	import InsightsPage from '#lib/features/insights/InsightsPage.svelte';
	import { sectionTitle } from '#lib/features/insights/sections.js';
	import StrengthPanels from '#lib/features/insights/strength/StrengthPanels.svelte';
	import { statsRangeView } from '#lib/features/insights/strength/view.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const i18n = useI18n();
	// The API answers with the window it read; the tabs follow that, not the URL.
	const range = $derived(statsRangeView(i18n, data.strength.range));
</script>

<InsightsPage title={sectionTitle(i18n, 'strength')} active="strength" {range}>
	<StrengthPanels strength={data.strength} focus={data.focus} />
</InsightsPage>
