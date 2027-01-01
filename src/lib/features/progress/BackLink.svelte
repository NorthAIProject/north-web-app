<!-- Back to the progress page, above the title of each page under it. -->
<script lang="ts">
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import { useI18n } from '#lib/i18n/index.js';
	const i18n = useI18n();
</script>

<a href="/app/progress" class="text-muted-foreground hover:text-foreground -ml-1 inline-flex min-h-6 items-center gap-1 text-sm">
	<ChevronLeftIcon class="size-4" />{i18n.t('progress.title')}
</a>
