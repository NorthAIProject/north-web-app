<!--
	A panel whose read failed. The rest of the page stands; this one says so
	and offers to read again (every training-stats read reloads together).
-->
<script lang="ts">
	import { invalidate } from '$app/navigation';
	import { Card, CardContent } from '#lib/components/ui/card/index.js';
	import { useI18n } from '#lib/i18n/index.js';

	const i18n = useI18n();
	let busy = $state(false);

	async function retry() {
		busy = true;
		try {
			await invalidate('north:insights');
		} finally {
			busy = false;
		}
	}
</script>

<Card class="border-hairline bg-surface" data-testid="stats-panel-error">
	<CardContent
		class="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between"
	>
		<p class="text-sm text-muted-foreground" role="status">{i18n.t('insights.stats.error')}</p>
		<button
			type="button"
			class="inline-flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-signal outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
			onclick={retry}
			disabled={busy}
		>
			{i18n.t('insights.stats.retry')}
		</button>
	</CardContent>
</Card>
