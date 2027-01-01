<!-- How far a range should be trusted, in words; amber only when tape and photos disagree. -->
<script lang="ts">
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { useI18n } from '#lib/i18n/index.js';
	import { openText, type Composition } from './view.js';

	let { fat }: { fat: NonNullable<Composition['bodyFat']> } = $props();
	const i18n = useI18n();
	const text = $derived(openText(i18n, 'progress.fat.confidence', fat.confidence));
</script>

{#if text}
	<Badge variant="outline" class={fat.agreement === 'differs' ? 'border-warning/40 text-warning' : ''} data-testid="fat-confidence">{text}</Badge>
{/if}
