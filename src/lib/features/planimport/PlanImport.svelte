<!--
	Importing a plan, whatever kind it is. The server finds the workout plan,
	the meal plan or both in a file, and each is reviewed and saved in turn;
	`expected` is only the page this is, tried first.
-->
<script lang="ts">
	import { applyAction, type ActionResult } from '$app/forms';
	import { pageTitle } from '#lib/brand.js';
	import ImportReview from '#lib/features/training/ImportReview.svelte';
	import { useI18n } from '#lib/i18n/index.js';
	import MealReview from './MealReview.svelte';
	import PlanUpload from './PlanUpload.svelte';
	import { answered, foundNote, waitingPlans, type ParsedPlans, type PlanKind } from './queue.js';
	import type { Message } from './server.js';
	import { say } from './view.js';

	let { expected, found, error }: { expected: PlanKind; found?: ParsedPlans; error?: Message } = $props();
	const i18n = useI18n();

	// Set again by every new upload.
	let waiting = $derived(found ? waitingPlans(found, expected) : []);
	let lost = $derived(error);
	const plan = $derived(waiting[0]);
	const note = $derived(foundNote(waiting, expected));
	const notes = $derived([note && i18n.t(note), found?.unread].filter((n): n is string => !!n));

	// While another plan waits, a save must not leave the page: it would take
	// that plan with it. The last one saves as an import of its own does.
	const more = $derived(waiting.length > 1);

	function next() {
		waiting = waiting.slice(1);
	}

	async function onresult(result: ActionResult) {
		if (result.type === 'redirect') return next();
		if (result.type === 'error') return applyAction(result);
		const again = answered(plan, result.data);
		if (!again) {
			lost = { key: 'planimport.err.expired' };
			waiting = [];
			return;
		}
		waiting = [again, ...waiting.slice(1)];
	}
</script>

<svelte:head>
	<title>{pageTitle(i18n.t(plan ? 'planimport.review.title' : 'planimport.upload.title'))}</title>
</svelte:head>

{#if plan?.kind === 'workout'}
	{#key plan}
		<ImportReview
			draft={plan.draft}
			error={say(i18n, plan.error)}
			{notes}
			onresult={more ? onresult : undefined}
			onskip={more ? next : undefined}
		/>
	{/key}
{:else if plan}
	<MealReview view={plan.view} {notes} onresult={more ? onresult : undefined} onskip={more ? next : undefined} />
{:else}
	<PlanUpload {expected} error={lost} />
{/if}
