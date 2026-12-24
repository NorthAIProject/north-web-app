<!--
	Short facts on one line, set apart by space instead of a separator character.
	The literal space keeps them apart for screen readers and copied text.
-->
<script lang="ts">
	let { parts, class: className = '' }: { parts: string[]; class?: string } = $props();
</script>

<span class={['flex flex-wrap gap-x-3', className]}>
	{#each parts as part, i (i)}<span class="tabular-nums">{part}</span>{' '}{/each}
</span>
