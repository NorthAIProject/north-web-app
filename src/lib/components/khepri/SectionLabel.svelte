<!-- The heading of a panel or a group inside a page: sentence case, body font. -->
<script lang="ts">
	import { cn } from '#lib/utils.js';

	let { text, class: className = '' }: { text: string; class?: string } = $props();
</script>

<span class={cn('text-sm font-medium', className)}>{text}</span>
