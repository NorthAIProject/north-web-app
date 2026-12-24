<!-- Account settings (Go: web/settings/settings.templ Page). -->
<script lang="ts">
	import { discordUrl, pageTitle, productName } from '#lib/brand.js';
	import Mascot from '#lib/components/khepri/Mascot.svelte';
	import SectionLabel from '#lib/components/khepri/SectionLabel.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import AIConsentCard from '#lib/features/settings/AIConsentCard.svelte';
	import DietsCard from '#lib/features/settings/DietsCard.svelte';
	import NotificationsCard from '#lib/features/settings/NotificationsCard.svelte';
	import PreferencesCard from '#lib/features/settings/PreferencesCard.svelte';
	import ProfileCard from '#lib/features/settings/ProfileCard.svelte';
	import YourDataCard from '#lib/features/settings/YourDataCard.svelte';
	import { useI18n } from '#lib/i18n/index.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const i18n = useI18n();

	// A rejected form comes back with what was typed and its messages; the
	// other forms keep showing what is saved (Go: render with one form filled).
	const failed = (name: string) => (form?.form === name ? form : undefined);
	const errorsFor = (name: string): Record<string, string> => failed(name)?.errors ?? {};
	const profileValues = $derived({ ...data.profile, ...failed('profile')?.values });
	const notificationValues = $derived({
		...data.notifications,
		...failed('notifications')?.values
	});
	const preferenceValues = $derived({
		...data.preferences,
		...failed('preferences')?.values
	});
	const posthogCapture = () => {
		const ph = (window as { posthog?: { capture: (e: string, p: object) => void } }).posthog;
		ph?.capture('discord_link_clicked', { surface: 'settings' });
	};
</script>

<svelte:head><title>{pageTitle(i18n.t('settings.mono'))}</title></svelte:head>

<div class="mx-auto w-full max-w-6xl space-y-6 p-6 md:p-8">
	<header>
		<h1 class="text-2xl font-medium tracking-tight">{i18n.t('nav.settings')}</h1>
		<p class="mt-1 text-sm leading-relaxed text-muted-foreground">{i18n.t('settings.intro')}</p>
	</header>
	<ProfileCard values={profileValues} errors={errorsFor('profile')} />
	<NotificationsCard values={notificationValues} errors={errorsFor('notifications')} />
	<PreferencesCard values={preferenceValues} errors={errorsFor('preferences')} />
	<DietsCard diets={data.diets} />
	<AIConsentCard status={data.aiConsent.status} recipients={data.aiConsent.recipients} />

	<!-- A doorway, not a section: managing agent keys has a page of its own. -->
	<Card.Root class="border-hairline bg-surface">
		<Card.Header>
			<Card.Title>{i18n.t('settings.agents.title')}</Card.Title>
			<Card.Description>{i18n.t('settings.agents.desc')}</Card.Description>
		</Card.Header>
		<Card.Content>
			<div class="flex flex-wrap gap-2">
				<Button href="/app/settings/connections" variant="outline"
					>{i18n.t('settings.agents.manage')}</Button
				>
				<Button href="/app/settings/activity" variant="outline"
					>{i18n.t('settings.agents.activity')}</Button
				>
				<Button href="/app/settings/news-ticker" variant="outline"
					>{i18n.t('news.settings.title')}</Button
				>
			</div>
		</Card.Content>
	</Card.Root>

	<YourDataCard email={data.profile.email} deleteError={failed('delete')?.message ?? ''} />

	<!-- The one place about Rumosol rather than the person; it sits last. -->
	<Card.Root class="border-hairline bg-surface">
		<Card.Content>
			<div class="flex items-center gap-4">
				<Mascot id="settings-mascot" size="md" />
				<div class="space-y-1">
					<SectionLabel text={i18n.t('settings.about.label')} />
					<p class="text-sm leading-relaxed">{i18n.tf('settings.about.body', productName)}</p>
					<a
						href={discordUrl}
						target="_blank"
						rel="noopener noreferrer"
						onclick={posthogCapture}
						class="inline-block text-sm text-foreground underline underline-offset-4"
					>
						{i18n.t('settings.about.discord')}
					</a>
				</div>
			</div>
		</Card.Content>
	</Card.Root>
</div>
