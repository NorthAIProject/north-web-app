<script lang="ts">
	import PlanImport from '#lib/features/planimport/PlanImport.svelte';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
</script>

<PlanImport expected="workout" found={form?.found} error={form?.upload?.error} />
