<script lang="ts">
	import { pageTitle } from '#lib/brand.js';
	import BackLink from '#lib/features/progress/BackLink.svelte';
	import NewCheck from '#lib/features/progress/NewCheck.svelte';
	import { profiles, type Profile } from '#lib/features/progress/bodycomp.js';
	import { lastPhotos, localToday, pageCheck } from '#lib/features/progress/view.js';
	import { useI18n } from '#lib/i18n/index.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const i18n = useI18n();

	const last = $derived(lastPhotos(data.checks.map((c) => pageCheck(i18n, c, undefined, data.units))));
	// Last time's equation, else the one that goes with the sex the calculator was told.
	const profile = $derived.by((): Profile => {
		const was = data.checks.find((c) => c.equationProfile)?.equationProfile ?? data.person.sex;
		return profiles.find((p) => p === was) ?? '';
	});
	const allowed = $derived(data.aiConsent?.status !== 'declined');
	const reader = $derived(
		data.assist.bodyFat && allowed ? { label: data.assist.providerLabel ?? '', own: data.assist.ownProvider } : null
	);
</script>

<svelte:head><title>{pageTitle(i18n.t('progress.new'))}</title></svelte:head>

<div class="mx-auto w-full max-w-3xl space-y-6 p-6 md:p-8" data-testid="progress-new-page">
	<header class="space-y-2">
		<BackLink />
		<h1 class="text-2xl font-medium tracking-tight">{i18n.t('progress.new')}</h1>
	</header>
	<NewCheck
		today={localToday(data.user.timezone)}
		units={data.units}
		known={data.person}
		{profile}
		ageGate={data.person.ageGate}
		{reader}
		consentNeeded={!!data.assist.bodyFat && !allowed}
		{last}
	/>
</div>
