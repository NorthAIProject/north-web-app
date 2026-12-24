<!--
	One description of each analysis state: watching, failed, or the result
	(north-client web/form StatusFragment + result + issueCard). The page polls
	and hands the latest check in; onselect moves the clip to an issue's moment,
	and the still the issue was seen in sits beside its cue.
-->
<script lang="ts">
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { useI18n } from '#lib/i18n/index.js';
	import {
		confidenceBadge,
		inProgress,
		isFailed,
		issuesHeading,
		readFromStills,
		severityBadge,
		timestamp,
		trustworthy,
		type FormCheck
	} from './view.js';

	let {
		check,
		selected = null,
		onselect
	}: { check: FormCheck; selected?: number | null; onselect: (index: number) => void } = $props();
	const i18n = useI18n();
</script>

<div id="analysis-status">
	{#if inProgress(check)}
		<Card.Root>
			<Card.Content>
				<div class="text-muted-foreground flex items-center gap-3 py-6 text-sm" role="status">
					<span
						class="border-muted-foreground/30 border-t-muted-foreground size-4 motion-safe:animate-spin rounded-full border-2"
					></span>
					{i18n.t('form.status.watching')}
				</div>
			</Card.Content>
		</Card.Root>
	{:else if isFailed(check)}
		<Alert.Root variant="destructive">
			<Alert.Title>{i18n.t('form.status.failed')}</Alert.Title>
			<Alert.Description>{check.error || i18n.t('form.status.failed.desc')}</Alert.Description>
		</Alert.Root>
	{:else if check.result}
		{@const a = check.result}
		{@const confidence = confidenceBadge(i18n, a.confidence)}
		<Card.Root class="mb-4">
			<Card.Header>
				<div class="flex items-center justify-between gap-3">
					<Card.Title class="text-base">{i18n.t('form.result.title')}</Card.Title>
					{#if confidence}<Badge variant={confidence.variant}>{confidence.label}</Badge>{/if}
				</div>
			</Card.Header>
			<Card.Content>
				<p class="text-muted-foreground text-sm">{a.summary}</p>
				{#if readFromStills(check)}
					<p class="text-muted-foreground mt-3 text-xs">
						{i18n.tf('form.result.stills', check.frames?.length ?? 0)}
					</p>
				{/if}
			</Card.Content>
		</Card.Root>
		{#if !trustworthy(a)}
			<!-- Low confidence deliberately produces no findings; saying so is the point. -->
			<Alert.Root>
				<Alert.Description>{i18n.t('form.result.unclear')}</Alert.Description>
			</Alert.Root>
		{:else if a.issues.length === 0}
			<Alert.Root>
				<Alert.Description>{i18n.t('form.result.clean')}</Alert.Description>
			</Alert.Root>
		{:else}
			<h2 class="mb-3 text-sm font-medium">
				{issuesHeading(i18n, a.issues.length)}
			</h2>
			<div class="space-y-3">
				{#each a.issues as issue, i (i)}
					{@const severity = severityBadge(i18n, issue.severity)}
					<Card.Root class={selected === i ? 'border-signal' : ''}>
						<Card.Content>
							<div class="flex items-start gap-3">
								<button
									type="button"
									onclick={() => onselect(i)}
									class="border-border hover:bg-accent shrink-0 rounded-md border px-2 py-1 text-xs tabular-nums transition-colors"
								>
									{timestamp(issue.at)}
								</button>
								<div class="min-w-0 flex-1">
									<div class="mb-1">
										{#if issue.severity === 'critical'}
											<Badge variant={severity.variant}>{severity.label}</Badge>
										{:else}
											<span class="text-muted-foreground text-xs">{severity.label}</span>
										{/if}
									</div>
									<p class="text-sm">{issue.observation}</p>
									<p class="text-muted-foreground mt-1 text-sm">{issue.correction}</p>
								</div>
								{#if issue.frameUrl}
									<img
										src={issue.frameUrl}
										alt={i18n.tf('form.result.still.alt', timestamp(issue.at))}
										loading="lazy"
										class="border-border hidden h-24 w-auto shrink-0 rounded-md border object-contain sm:block"
									/>
								{/if}
							</div>
						</Card.Content>
					</Card.Root>
				{/each}
			</div>
		{/if}
	{/if}
</div>
