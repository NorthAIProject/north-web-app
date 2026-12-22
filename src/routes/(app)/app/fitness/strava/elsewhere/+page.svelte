<script lang="ts">
	import { pageTitle } from '#lib/brand.js';
	import MonoLabel from '#lib/components/khepri/MonoLabel.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { useI18n } from '#lib/i18n/index.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const i18n = useI18n();
</script>

<svelte:head><title>{pageTitle(i18n.t('fitness.strava.elsewhere.title'))}</title></svelte:head>

<div class="mx-auto w-full max-w-xl space-y-6 p-6 md:p-8">
	<header>
		<MonoLabel text="Strava" />
		<h1 class="mt-2 text-2xl font-medium tracking-tight">
			{i18n.t('fitness.strava.elsewhere.title')}
		</h1>
	</header>
	<div class="space-y-3 text-sm text-muted-foreground">
		<p>{i18n.t('fitness.strava.elsewhere.why')}</p>
		<p>{i18n.tf('fitness.strava.elsewhere.account', data.user.email)}</p>
		<p>{i18n.t('fitness.strava.elsewhere.after')}</p>
	</div>
	<div class="flex flex-wrap gap-3">
		<Button href={data.connectUrl}>{i18n.t('fitness.strava.elsewhere.go')}</Button>
		<Button href="/app/fitness" variant="outline">{i18n.t('fitness.act.back')}</Button>
	</div>
</div>
