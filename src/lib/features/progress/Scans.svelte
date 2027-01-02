<!--
	Results from a real scan. Each is its own dated point on the chart: it does
	not move any estimate and is not shown to whatever reads the photos.
-->
<script lang="ts">
	import { enhance } from '$app/forms';
	import Trash2Icon from '@lucide/svelte/icons/trash-2';
	import { Button } from '#lib/components/ui/button/index.js';
	import { describedBy, FieldMessage, withInvalidFocus } from '#lib/components/ui/field-message/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { useI18n } from '#lib/i18n/index.js';
	import ChoiceSelect from '#lib/features/calculator/ChoiceSelect.svelte';
	import ConfirmDelete from './ConfirmDelete.svelte';
	import { dateOnly, openText, type Scan } from './view.js';

	let {
		scans,
		today,
		values,
		errors
	}: {
		scans: Scan[];
		today: string;
		values: { scanned_on: string; method: string; body_fat_pct: string } | undefined;
		errors: Record<string, string>;
	} = $props();

	const i18n = useI18n();
	const tr = (msg: string | undefined) => (msg && i18n.has(msg) ? i18n.t(msg) : msg);
	const methods = ['dexa', 'bod_pod', 'hydrostatic', 'mri', 'other'] as const;
	const methodText = (m: string) => openText(i18n, 'progress.scan', m, i18n.t('progress.scan.other'));
</script>

<section class="space-y-4" aria-labelledby="scans" data-testid="progress-scans">
	<div class="space-y-1">
		<h2 id="scans" class="text-lg font-medium">{i18n.t('progress.scans')}</h2>
		<p class="text-muted-foreground max-w-prose text-sm">{i18n.t('progress.scans.help')}</p>
	</div>
	{#if scans.length}
		<ul class="divide-hairline border-hairline divide-y border-y">
			{#each scans as s (s.id)}
				<li class="flex items-center justify-between gap-3 py-1.5 text-sm" data-testid="progress-scan">
					<span>{dateOnly(i18n.locale, s.scannedOn, '2 Jan 2006')} <span class="text-muted-foreground">{methodText(s.method)}</span></span>
					<span class="flex items-center gap-1">
						<span class="font-medium tabular-nums">{i18n.decimal(s.bodyFatPct, 1)}%</span>
						<ConfirmDelete
							action="?/deleteScan"
							id={s.id}
							title={i18n.t('progress.scan.delete.title')}
							body={i18n.t('progress.scan.delete.body')}
							label={i18n.t('progress.delete')}
							ariaLabel={i18n.t('progress.delete')}><Trash2Icon class="size-4" /></ConfirmDelete
						>
					</span>
				</li>
			{/each}
		</ul>
	{/if}
	<form method="post" action="?/addScan" class="grid grid-cols-1 items-start gap-4 sm:grid-cols-[1fr_1fr_1fr_auto]" use:enhance={withInvalidFocus()}>
		<div class="space-y-2">
			<Label for="scanned_on">{i18n.t('progress.date')}</Label>
			<Input
				id="scanned_on"
				class="appearance-none [&::-webkit-date-and-time-value]:text-left"
				name="scanned_on"
				type="date"
				max={today}
				value={values?.scanned_on || today}
				aria-invalid={errors.scanned_on ? 'true' : undefined}
				aria-describedby={describedBy('scanned_on', errors.scanned_on)}
			/>
			<FieldMessage id="scanned_on" error={tr(errors.scanned_on)} />
		</div>
		<div class="space-y-2">
			<Label for="method">{i18n.t('progress.scan.method')}</Label>
			<ChoiceSelect id="method" name="method" placeholder={methodText('dexa')} items={methods.map((m) => ({ value: m, label: methodText(m) }))} selected={values?.method ?? 'dexa'} />
		</div>
		<div class="space-y-2">
			<Label for="body_fat_pct">{i18n.t('progress.trend.fat')} <span class="text-muted-foreground font-normal">(%)</span></Label>
			<Input
				id="body_fat_pct"
				name="body_fat_pct"
				inputmode="decimal"
				autocomplete="off"
				value={values?.body_fat_pct ?? ''}
				aria-invalid={errors.body_fat_pct ? 'true' : undefined}
				aria-describedby={describedBy('body_fat_pct', errors.body_fat_pct)}
			/>
			<FieldMessage id="body_fat_pct" error={tr(errors.body_fat_pct)} />
		</div>
		<Button type="submit" variant="outline" class="sm:mt-6.75" data-testid="scan-add">{i18n.t('progress.scan.add')}</Button>
	</form>
</section>
