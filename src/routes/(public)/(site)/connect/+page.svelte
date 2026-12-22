<!--
	How to connect an AI assistant to Rumosol over MCP. Public, so somebody can
	read what connecting involves before signing up; the keys themselves are
	made in /app/settings/connections. No tool list here: the assistant reads
	that from the server once it is connected.
-->
<script lang="ts">
	import MonoLabel from '#lib/components/khepri/MonoLabel.svelte';
	import { buttonVariants } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { CopyButton } from '#lib/components/ui/copybutton/index.js';
	import PageTitle from '#lib/features/landing/PageTitle.svelte';
	import CopyBlock from '#lib/features/settings/CopyBlock.svelte';
	import { connectorUrl, museMessage } from '#lib/features/settings/muse.js';
	import { useI18n } from '#lib/i18n/index.js';

	const i18n = useI18n();
	const t = i18n.t;
	const message = museMessage(connectorUrl);
	const details = `Transport: streamable HTTP
URL:       ${connectorUrl}
Header:    Authorization: Bearer <your key>`;
</script>

<PageTitle title={t('connect.title')} />

<article class="mx-auto w-full max-w-2xl space-y-6 px-6 py-16">
	<header>
		<MonoLabel text="MCP" />
		<h1 class="mt-2 text-3xl font-medium tracking-tight text-balance">{t('connect.title')}</h1>
		<p class="mt-3 text-sm leading-relaxed text-muted-foreground">{t('connect.lede')}</p>
		<div class="mt-5">
			<span class="font-mono text-xs tracking-wide text-muted-foreground uppercase"
				>{t('connect.url')}</span
			>
			<div class="mt-1.5 flex items-center gap-2">
				<code
					id="connect-url"
					class="min-w-0 flex-1 truncate rounded-md border border-hairline bg-background px-3 py-2 font-mono text-sm"
					>{connectorUrl}</code
				>
				<CopyButton targetId="connect-url" />
			</div>
		</div>
	</header>

	<Card.Root class="border-hairline bg-surface">
		<Card.Header>
			<Card.Title>{t('connect.oauth.title')}</Card.Title>
		</Card.Header>
		<Card.Content>
			<ol class="list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-muted-foreground">
				<li>{t('connect.oauth.step.open')}</li>
				<li>{t('connect.oauth.step.add')}</li>
				<li>{t('connect.oauth.step.paste')}</li>
				<li>{t('connect.oauth.step.signin')}</li>
			</ol>
		</Card.Content>
	</Card.Root>

	<Card.Root class="border-hairline bg-surface">
		<Card.Header>
			<Card.Title>{t('connect.muse.title')}</Card.Title>
		</Card.Header>
		<Card.Content>
			<ol class="list-decimal space-y-4 pl-5 text-sm leading-relaxed text-muted-foreground">
				<li>{t('connect.muse.step.key')}</li>
				<li>
					<p class="mb-2">{t('connect.muse.step.send')}</p>
					<CopyBlock
						heading={t('connect.muse.message')}
						id="connect-muse-message"
						lang="text"
						body={message}
					/>
				</li>
				<li>{t('connect.muse.step.paste')}</li>
			</ol>
		</Card.Content>
	</Card.Root>

	<Card.Root class="border-hairline bg-surface">
		<Card.Header>
			<Card.Title>{t('connect.generic.title')}</Card.Title>
			<Card.Description>{t('connect.generic.body')}</Card.Description>
		</Card.Header>
		<Card.Content>
			<CopyBlock
				heading={t('connect.generic.block')}
				id="connect-details"
				lang="text"
				body={details}
			/>
		</Card.Content>
	</Card.Root>

	<div class="space-y-2 text-sm leading-relaxed text-muted-foreground">
		<p>{t('connect.safety')}</p>
		<p>{t('connect.revoke')}</p>
	</div>

	<a href="/app/settings/connections" class={buttonVariants()}>{t('connect.settings')}</a>
</article>
