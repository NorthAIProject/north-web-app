<script lang="ts">
	import { pageTitle } from '#lib/brand.js';
	import PlanUpload from '#lib/features/planimport/PlanUpload.svelte';
	import ImportReview from '#lib/features/training/ImportReview.svelte';
	import { useI18n } from '#lib/i18n/index.js';
	import type { PageProps } from './$types';

	// Only reached by a refused save: the review again with the reason, or the
	// upload when the draft itself was lost.
	let { form }: PageProps = $props();
	const i18n = useI18n();
	const error = $derived(form?.errorKey ? i18n.t(form.errorKey) : (form?.error ?? ''));
</script>

<svelte:head>
	<title>{pageTitle(i18n.t(form?.draft ? 'planimport.review.title' : 'planimport.upload.title'))}</title>
</svelte:head>

{#if form?.draft}
	{#key form}
		<ImportReview draft={form.draft} {error} />
	{/key}
{:else}
	<PlanUpload expected="workout" error={error ? { text: error } : undefined} />
{/if}
