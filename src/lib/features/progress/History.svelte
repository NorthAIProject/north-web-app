<!--
	The checks so far, newest first, each number against the check before. The
	date opens the check; deleting asks first. When photos are kept, one button
	removes them all and leaves the numbers.
-->
<script lang="ts">
	import Trash2Icon from '@lucide/svelte/icons/trash-2';
	import EmptyState from '#lib/components/khepri/EmptyState.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { useI18n } from '#lib/i18n/index.js';
	import ConfirmDelete from './ConfirmDelete.svelte';
	import type { Check } from './view.js';

	let { checks }: { checks: Check[] } = $props();

	const i18n = useI18n();
</script>

<section class="space-y-3" aria-labelledby="progress-history" data-testid="progress-history">
	<h2 id="progress-history" class="text-lg font-medium">{i18n.t('progress.history')}</h2>
	{#if checks.length === 0}
		<EmptyState title={i18n.t('progress.history.empty')} body={i18n.t('progress.history.empty.help')} />
	{/if}
	{#each checks as c (c.id)}
		<Card.Root data-testid="progress-check">
			<Card.Content class="space-y-3 pt-6">
				<div class="flex items-center justify-between gap-2">
					<p class="font-medium"><a href="/app/progress/{c.id}" class="underline-offset-4 hover:underline" data-testid="progress-open">{c.date}</a></p>
					<div class="flex items-center gap-2">
						{#if c.assisted}
							<Badge variant="outline">{i18n.t('progress.assisted')}</Badge>
						{/if}
						<ConfirmDelete
							action="?/delete"
							id={c.id}
							title={i18n.t('progress.delete.title')}
							body={i18n.t('progress.delete.body')}
							label={i18n.t('progress.delete')}
							ariaLabel={i18n.t('progress.delete')}><Trash2Icon class="size-4" /></ConfirmDelete
						>
					</div>
				</div>
				{#if c.chips.length > 0 || c.range}
					<div class="flex flex-wrap gap-2">
						{#if c.range}
							<span class="border-hairline bg-surface rounded-lg border px-2 py-1 text-sm tabular-nums">
								<span class="text-muted-foreground mr-1 text-xs">{i18n.t('progress.fat.title')}</span>{c.range}
							</span>
						{/if}
						{#each c.chips as chip (chip.key)}
							<span class="border-hairline bg-surface rounded-lg border px-2 py-1 text-sm tabular-nums">
								<span class="text-muted-foreground mr-1 text-xs">{i18n.t(chip.key)}</span>{chip.value}
								{#if chip.delta}
									<span class="text-muted-foreground ml-1 text-xs">{chip.delta}</span>
								{/if}
								{#if chip.carried}
									<span class="text-muted-foreground ml-1 text-xs">({i18n.t('progress.carried')})</span>
								{/if}
							</span>
						{/each}
					</div>
				{/if}
				{#if c.photos.length > 0}
					<div class="flex gap-2">
						{#each c.photos as p (p.pose)}
							<a href={p.url} target="_blank" rel="noopener" class="border-hairline block w-20 overflow-hidden rounded-md border">
								<img src={p.url} alt={i18n.t(`progress.pose.${p.pose}`)} class="aspect-[3/4] w-full object-cover" loading="lazy" />
							</a>
						{/each}
					</div>
				{/if}
			</Card.Content>
		</Card.Root>
	{/each}
	<!-- Always offered with a history: this list is only the newest checks, and older ones may still hold photos. -->
	{#if checks.length > 0}
		<div class="flex flex-wrap items-center justify-between gap-3 pt-2">
			<p class="text-muted-foreground max-w-prose text-sm">{i18n.t('progress.private')}</p>
			<ConfirmDelete
				action="?/wipe"
				variant="outline"
				title={i18n.t('progress.wipe.title')}
				body={i18n.t('progress.wipe.body')}
				label={i18n.t('progress.wipe')}>{i18n.t('progress.wipe')}</ConfirmDelete
			>
		</div>
	{/if}
</section>
