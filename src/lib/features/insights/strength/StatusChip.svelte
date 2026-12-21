<!--
	A lift's state (Horizon's classifier: progressing, holding, plateau,
	sliding, insufficient). The words are the API's statusText; an icon says
	the direction too, so the colour is never the only signal. An unknown
	status is drawn neutral.
-->
<script lang="ts">
	import CircleDashedIcon from '@lucide/svelte/icons/circle-dashed';
	import MoveRightIcon from '@lucide/svelte/icons/move-right';
	import TrendingDownIcon from '@lucide/svelte/icons/trending-down';
	import TrendingUpIcon from '@lucide/svelte/icons/trending-up';
	import { cn } from '#lib/utils.js';
	import { statusTone } from './view.js';

	let { status, text }: { status: string; text: string } = $props();

	const tone = $derived(statusTone(status));
	const Icon = $derived(
		tone === 'up'
			? TrendingUpIcon
			: tone === 'down'
				? TrendingDownIcon
				: tone === 'flat'
					? MoveRightIcon
					: CircleDashedIcon
	);
</script>

<span
	class={cn(
		'inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium',
		tone === 'up' && 'border-success/40 text-success',
		tone === 'down' && 'border-warning/40 text-warning',
		(tone === 'flat' || tone === 'none') && 'border-hairline text-muted-foreground'
	)}
	data-testid="stats-lift-status"
	data-status={status}
>
	<Icon class="size-3.5" aria-hidden="true" />
	{text}
</span>
