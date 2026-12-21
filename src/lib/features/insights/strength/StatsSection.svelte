<!--
	One question on the training stats page: a <section> with its h2, a line
	saying what it reads and over which weeks, an optional control beside the
	heading (the strength range, the month), and its panels.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		id,
		title,
		desc,
		testid,
		controls,
		children
	}: {
		id: string;
		title: string;
		desc: string;
		testid: string;
		controls?: Snippet;
		children: Snippet;
	} = $props();
</script>

<section class="space-y-4" aria-labelledby="{id}-title" data-testid={testid}>
	<div class="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
		<div>
			<h2 id="{id}-title" class="text-base font-medium">{title}</h2>
			<p class="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">{desc}</p>
		</div>
		{@render controls?.()}
	</div>
	{@render children()}
</section>
