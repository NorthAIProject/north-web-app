<!-- north-client web/insights/summary.templ highlights: the sentences worth noticing. -->
<script lang="ts">
	import SectionLabel from '#lib/components/khepri/SectionLabel.svelte';
	import { useI18n } from '#lib/i18n/index.js';

	let { lines }: { lines: string[] } = $props();
	const i18n = useI18n();
</script>

<section class="space-y-3">
	<SectionLabel text={i18n.t('insights.summary.highlights')} />
	<ul class="border-hairline bg-surface/60 divide-hairline divide-y rounded-lg border">
		{#each lines as line, i (i)}
			<li class="p-4 text-sm leading-relaxed">{line}</li>
		{/each}
	</ul>
</section>
