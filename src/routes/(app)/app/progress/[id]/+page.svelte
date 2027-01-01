<script lang="ts">
	import { pageTitle } from '#lib/brand.js';
	import { Button, buttonVariants } from '#lib/components/ui/button/index.js';
	import StartForm from '#lib/features/coach/StartForm.svelte';
	import BackLink from '#lib/features/progress/BackLink.svelte';
	import ConfirmDelete from '#lib/features/progress/ConfirmDelete.svelte';
	import Result from '#lib/features/progress/Result.svelte';
	import { dateOnly, openText, pageCheck } from '#lib/features/progress/view.js';
	import { useI18n } from '#lib/i18n/index.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const i18n = useI18n();

	const date = $derived(dateOnly(i18n.locale, data.check.measuredOn, 'Mon 2 Jan 2006'));
	const pose = $derived(openText(i18n, 'progress.posestate', data.check.poseState));
</script>

<svelte:head><title>{pageTitle(i18n.t('progress.title'))}</title></svelte:head>

<div class="mx-auto w-full max-w-3xl space-y-8 p-6 md:p-8" data-testid="progress-result">
	<header class="flex flex-wrap items-end justify-between gap-3">
		<div class="space-y-2">
			<BackLink />
			<h1 class="text-2xl font-medium tracking-tight">{date}</h1>
			{#if pose}<p class="text-muted-foreground text-sm">{pose}</p>{/if}
		</div>
		<Button href="/app/progress/new" variant="outline" size="sm">{i18n.t('progress.new')}</Button>
	</header>

	<Result check={data.check} row={pageCheck(i18n, data.check, data.older, data.units)} units={data.units} />

	<footer class="border-hairline flex flex-wrap items-center gap-2 border-t pt-6">
		<StartForm draft={i18n.tf('progress.coach.draft', date)}>
			<button type="submit" class={buttonVariants({ variant: 'outline' })}>{i18n.t('progress.coach')}</button>
		</StartForm>
		<Button href="/app/progress/trends" variant="ghost">{i18n.t('progress.trends')}</Button>
		<span class="ml-auto">
			<ConfirmDelete
				action="?/delete"
				size="default"
				title={i18n.t('progress.delete.title')}
				body={i18n.t('progress.delete.body')}
				label={i18n.t('progress.delete')}>{i18n.t('progress.delete')}</ConfirmDelete
			>
		</span>
	</footer>
</div>
