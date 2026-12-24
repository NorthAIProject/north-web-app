<!-- Connect your AI assistant: agent connections and the model provider (Go: web/settings/connections.templ ConnectionsPage). -->
<script lang="ts">
	import SectionLabel from '#lib/components/khepri/SectionLabel.svelte';
	import { enhance } from '$app/forms';
	import { pageTitle } from '#lib/brand.js';
	import { formatTime } from '#lib/components/khepri/dates.js';
	import { Button, buttonVariants } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Collapsible from '#lib/components/ui/collapsible/index.js';
	import { CopyButton } from '#lib/components/ui/copybutton/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import CalendarCard from '#lib/features/settings/CalendarCard.svelte';
	import ConnectCard from '#lib/features/settings/ConnectCard.svelte';
	import ConnectionStatus from '#lib/features/settings/ConnectionStatus.svelte';
	import CopyBlock from '#lib/features/settings/CopyBlock.svelte';
	import { museMessageFor } from '#lib/features/settings/muse.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import {
		FieldMessage,
		describedBy,
		withInvalidFocus
	} from '#lib/components/ui/field-message/index.js';
	import ProviderCard from '#lib/features/settings/ProviderCard.svelte';
	import TelegramCard from '#lib/features/settings/TelegramCard.svelte';
	import { useI18n } from '#lib/i18n/index.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const i18n = useI18n();

	const timezone = $derived(data.user.timezone || 'UTC');
	const list = $derived(data.connections.connections);
	const issued = $derived(form?.form === 'create' && 'issued' in form ? form.issued : undefined);
	const createFailed = $derived(form?.form === 'create' && 'errors' in form ? form : undefined);
	const telegramCode = $derived(
		form?.form === 'telegram' && 'telegramCode' in form ? form.telegramCode : ''
	);
	const calendarError = $derived(
		form?.form === 'calendar' && 'message' in form ? form.message : ''
	);
	const aiFailed = $derived(form?.form === 'ai' && 'errors' in form ? form : undefined);
	// A key created from the Muse card: its issued card leaves out the setup
	// prompt, which carries the key inline, because Muse asks for the key
	// through its own secure credential prompt.
	const museIssued = $derived(Boolean(issued && form && 'muse' in form && form.muse));
	const museFailed = $derived(
		createFailed && 'muse' in createFailed && createFailed.muse ? createFailed : undefined
	);
	// A manual-key submission with errors opens the collapsed card again.
	let manualOpen = $derived(Boolean(createFailed) && !museFailed);
	// The server's text, or the same template built here for an older server.
	const museText = $derived(museMessageFor(data.connections));

	const copied = () => {
		const ph = (window as { posthog?: { capture: (e: string, p: object) => void } }).posthog;
		ph?.capture('mcp_connector_url_copied', { surface: 'settings' });
	};
	// An OAuth access token lasts an hour and is replaced in place: a past
	// expiry means "needs refreshing", not "gone".
	const expired = (at?: string) => Boolean(at && new Date(at).getTime() < Date.now());
</script>

<svelte:head><title>{pageTitle(i18n.t('nav.agent-connections'))}</title></svelte:head>

<div class="mx-auto w-full max-w-2xl space-y-6 p-6 md:p-8">
	<header>
		<!-- "Connections" stays above the title: the page also holds Telegram,
		     the calendar and the model provider. -->
		<SectionLabel text={i18n.t('settings.kpi.connections')} />
		<h1 class="mt-2 text-2xl font-medium tracking-tight">{i18n.t('nav.agent-connections')}</h1>
		<p class="mt-1 text-sm leading-relaxed text-muted-foreground">{i18n.t('conn.intro')}</p>
		<a
			href="/app/settings"
			class="mt-3 inline-block text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
		>
			{i18n.t('conn.back')}
		</a>
	</header>

	{#if issued}
		<!-- The loudest thing on the page: the one moment this token exists outside the agent. -->
		<Card.Root class="border-signal/40 bg-signal/5">
			<Card.Header>
				<Card.Title>{i18n.tf('conn.issued.ready', issued.connection.name)}</Card.Title>
				<Card.Description>{i18n.t('conn.issued.desc')}</Card.Description>
			</Card.Header>
			<Card.Content>
				<div class="space-y-5">
					<CopyBlock
						heading={i18n.t('conn.issued.key')}
						id="issued-token"
						lang="text"
						body={issued.token}
					/>
					{#if museIssued}
						<p class="text-sm leading-relaxed text-muted-foreground">
							{i18n.t('conn.muse.issued')}
						</p>
					{:else}
						<CopyBlock
							heading={issued.setup.configLabel ?? ''}
							id="issued-config"
							lang={issued.setup.configLang ?? ''}
							body={issued.setup.config ?? ''}
						/>
						{#if issued.setup.safe}
							<div>
								<p class="mb-2 text-sm leading-relaxed text-muted-foreground">
									{issued.setup.safeNote}
								</p>
								<CopyBlock
									heading={issued.setup.safeLabel ?? ''}
									id="issued-safe"
									lang={issued.setup.safeLang ?? ''}
									body={issued.setup.safe}
								/>
								<CopyBlock
									heading={i18n.t('conn.issued.env')}
									id="issued-export"
									lang="bash"
									body={issued.setup.export ?? ''}
								/>
							</div>
						{/if}
						<div>
							<p class="mb-2 text-sm leading-relaxed text-muted-foreground">
								{i18n.t('conn.issued.prompt.note')}
							</p>
							<CopyBlock
								heading={i18n.t('conn.issued.prompt')}
								id="issued-prompt"
								lang="text"
								body={issued.setup.prompt ?? ''}
							/>
						</div>
					{/if}
				</div>
			</Card.Content>
		</Card.Root>
	{/if}

	<!-- One value to paste; manual keys are collapsed beneath it. -->
	<Card.Root class="border-signal/40 bg-signal/5">
		<Card.Header>
			<Card.Title>{i18n.t('conn.url.title')}</Card.Title>
			<Card.Description>{i18n.t('conn.url.desc')}</Card.Description>
		</Card.Header>
		<Card.Content>
			<!-- What a connected assistant can answer. Each example is served by a
			     real tool in north-client internal/mcpserver/testdata/tools.golden.json;
			     check that file before adding one. -->
			<div class="mb-5 border-b border-hairline pb-4">
				<h3 class="text-sm font-medium">{i18n.t('conn.examples.title')}</h3>
				<p class="mt-1 text-sm leading-relaxed text-muted-foreground">
					{i18n.t('conn.examples.intro')}
				</p>
				<ul class="mt-2 space-y-1 text-sm leading-relaxed">
					<!-- list_check_ins -->
					<li>{i18n.t('conn.examples.mood')}</li>
					<!-- search_goals (progress and target date) -->
					<li>{i18n.t('conn.examples.goals')}</li>
					<!-- get_fitness_summary (recent sessions) -->
					<li>{i18n.t('conn.examples.training')}</li>
				</ul>
			</div>
			<div class="flex items-center gap-2">
				<code
					id="connector-url"
					class="min-w-0 flex-1 truncate rounded-md border border-hairline bg-background px-3 py-2 font-mono text-sm"
					>{data.connections.connectorUrl}</code
				>
				<CopyButton targetId="connector-url" oncopied={copied} />
			</div>
			<!-- Claude and ChatGPT sign in over OAuth: the URL is all they need. -->
			<div class="mt-5 border-t border-hairline pt-4">
				<h3 class="text-sm font-medium">{i18n.t('conn.oauth.title')}</h3>
				<ol class="mt-2 list-decimal space-y-1 pl-5 text-sm leading-relaxed text-muted-foreground">
					<li>{i18n.t('conn.oauth.step.open')}</li>
					<li>{i18n.t('conn.oauth.step.add')}</li>
					<li>{i18n.t('conn.oauth.step.paste')}</li>
					<li>{i18n.t('conn.oauth.step.signin')}</li>
				</ol>
			</div>
			<a
				href="/connect"
				class="mt-4 inline-block text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
			>
				{i18n.t('conn.guide')} <span aria-hidden="true">→</span>
			</a>
		</Card.Content>
	</Card.Root>

	<!-- Muse builds the connector itself; it needs a key and a message that holds none. -->
	<Card.Root id="connect-muse" class="border-hairline bg-surface">
		<Card.Header>
			<Card.Title>{i18n.t('conn.muse.title')}</Card.Title>
			<Card.Description>{i18n.t('conn.muse.desc')}</Card.Description>
		</Card.Header>
		<Card.Content>
			<ol class="list-decimal space-y-5 pl-5 text-sm leading-relaxed">
				<li>
					<p>{i18n.t('conn.muse.step.key')}</p>
					<form
						method="post"
						action="?/create"
						class="mt-3 space-y-3"
						use:enhance={withInvalidFocus(
							() =>
								async ({ update }) =>
									update({ reset: false })
						)}
					>
						<input type="hidden" name="client_kind" value="other" />
						<input type="hidden" name="flow" value="muse" />
						<div class="space-y-2">
							<Label for="name-muse">{i18n.t('conn.name')}</Label>
							<Input
								id="name-muse"
								name="name"
								value={museFailed?.values?.name || 'Muse'}
								required
								aria-invalid={museFailed?.errors?.name ? true : undefined}
								aria-describedby={describedBy('name-muse', museFailed?.errors?.name)}
							/>
							<FieldMessage id="name-muse" error={museFailed?.errors?.name} />
						</div>
						<Button type="submit" variant="outline" size="sm">{i18n.t('conn.muse.create')}</Button>
					</form>
				</li>
				<li>
					<p class="mb-2">{i18n.t('conn.muse.step.send')}</p>
					<CopyBlock
						heading={i18n.t('conn.muse.message')}
						id="muse-message"
						lang="text"
						body={museText}
					/>
				</li>
				<li>{i18n.t('conn.muse.step.paste')}</li>
			</ol>
			<p class="mt-5 text-sm leading-relaxed text-muted-foreground">{i18n.t('conn.muse.safety')}</p>
		</Card.Content>
	</Card.Root>

	<Card.Root class="border-hairline bg-surface">
		<Card.Header>
			<Card.Title>{i18n.t('conn.list.title')}</Card.Title>
			<Card.Description>{i18n.t('conn.list.desc')}</Card.Description>
		</Card.Header>
		<Card.Content>
			{#if list.length === 0}
				<p class="text-sm leading-relaxed text-muted-foreground">{i18n.t('conn.list.empty')}</p>
			{:else}
				<ul class="divide-y divide-hairline">
					{#each list as conn (conn.id)}
						<li class="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
							<div class="min-w-0">
								<p class="truncate text-sm font-medium">{conn.name}</p>
								<p class="mt-0.5 flex gap-3 text-xs text-muted-foreground">
									<span>{conn.kindLabel}</span>{' '}<span class="font-mono">{conn.tokenPrefix}…</span>
								</p>
								<p class="mt-0.5 text-xs text-muted-foreground">
									{i18n.tf(
										'settings.conn.added',
										formatTime(i18n.locale, conn.createdAt, '2 Jan 2006', timezone)
									)},
									<ConnectionStatus id={conn.id} lastUsedAt={conn.lastUsedAt} {timezone} />
									{#if expired(conn.expiresAt)}
										<span class="text-muted-foreground ml-1">({i18n.t('conn.list.expired')})</span>
									{/if}
								</p>
							</div>
							<!-- Revoking is instant and cannot be undone, so it asks first. -->
							<Dialog.Root>
								<Dialog.Trigger class={buttonVariants({ variant: 'outline', size: 'sm' })}
									>{i18n.t('conn.revoke')}</Dialog.Trigger
								>
								<Dialog.Content>
									<Dialog.Header>
										<Dialog.Title>{i18n.tf('conn.revoke.title', conn.name)}</Dialog.Title>
										<Dialog.Description>{i18n.t('conn.revoke.desc')}</Dialog.Description>
									</Dialog.Header>
									<Dialog.Footer>
										<Dialog.Close class={buttonVariants({ variant: 'outline' })}
											>{i18n.t('conn.keep')}</Dialog.Close
										>
										<form method="post" action="?/revoke" use:enhance>
											<input type="hidden" name="id" value={conn.id} />
											<Button type="submit" variant="destructive">{i18n.t('conn.revoke')}</Button>
										</form>
									</Dialog.Footer>
								</Dialog.Content>
							</Dialog.Root>
						</li>
					{/each}
				</ul>
			{/if}
		</Card.Content>
	</Card.Root>

	<Collapsible.Root bind:open={manualOpen}>
		<Collapsible.Trigger>{i18n.t('conn.url.manual')}</Collapsible.Trigger>
		<Collapsible.Content>
			<ConnectCard
				previews={data.connections.previews}
				kind={createFailed?.values?.kind}
				name={createFailed?.values?.name}
				errors={createFailed?.errors}
			/>
		</Collapsible.Content>
	</Collapsible.Root>

	{#if data.telegram.enabled}
		<TelegramCard telegram={data.telegram} code={telegramCode} {timezone} />
		<CalendarCard calendar={data.calendar} error={calendarError} />
	{/if}
	<ProviderCard ai={data.ai} values={aiFailed?.values} errors={aiFailed?.errors} />
</div>
