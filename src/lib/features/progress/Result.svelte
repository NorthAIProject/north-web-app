<!--
	One check's result. Body fat is a range with what it rests on beside it;
	when tape and photos disagree, both are named and the range holds both.
-->
<script lang="ts">
	import CircleAlertIcon from '@lucide/svelte/icons/circle-alert';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { useI18n } from '#lib/i18n/index.js';
	import Confidence from './Confidence.svelte';
	import FatRange from './FatRange.svelte';
	import TargetSlider from './TargetSlider.svelte';
	import { compositionTiles, openText, percentRange, type ApiCheck, type Check, type Units } from './view.js';

	let { check, row, units }: { check: ApiCheck; row: Check; units: Units } = $props();
	const i18n = useI18n();

	const comp = $derived(check.composition);
	const fat = $derived(comp?.bodyFat);
	const photo = $derived(check.photoEstimate);
	const tiles = $derived(comp ? compositionTiles(i18n, comp, units) : []);
	const tape = $derived(comp?.tapePct != null ? `${i18n.decimal(Math.round(comp.tapePct), 0)}%` : '');
	const source = $derived(openText(i18n, 'progress.fat.source', fat?.source));
	const light = $derived(openText(i18n, 'progress.light', photo?.lighting));
	// Why there is no range, in the order someone can do something about it.
	const missing = $derived(
		fat ? '' : openText(i18n, 'progress.age', comp?.unavailable) || i18n.t(check.equationProfile === 'skip' ? 'progress.fat.none.skip' : 'progress.fat.none')
	);
</script>

<Card.Root data-testid="result-fat">
	<Card.Header>
		<div class="flex flex-wrap items-start justify-between gap-2">
			<Card.Title>{i18n.t('progress.fat.title')}</Card.Title>
			{#if fat}<Confidence {fat} />{/if}
		</div>
	</Card.Header>
	<Card.Content class="space-y-4">
		{#if fat}
			<p class="text-4xl font-medium tracking-tight tabular-nums" data-testid="result-range">{percentRange(i18n, fat)}</p>
			<!-- Alone, the tape is the range; its own number is only worth a mark beside the photos. -->
			<FatRange low={fat.low} high={fat.high} tape={photo ? comp?.tapePct : undefined} differs={fat.agreement === 'differs'} />
			{#if fat.agreement === 'differs' && photo}
				<Alert.Root data-testid="result-conflict">
					<CircleAlertIcon class="text-warning!" />
					<Alert.Title class="line-clamp-none">{i18n.t('progress.fat.differs')}</Alert.Title>
					<Alert.Description>{i18n.tf('progress.fat.differs.body', tape, percentRange(i18n, photo))}</Alert.Description>
				</Alert.Root>
			{:else if fat.agreement === 'agrees'}
				<p class="text-sm">{i18n.t('progress.fat.agrees')}</p>
			{/if}
			{#if source}<p class="text-muted-foreground text-sm">{source}</p>{/if}
		{:else}
			<p class="text-muted-foreground text-sm" data-testid="result-missing">
				{missing}
				{#if comp?.unavailable === 'birth_date'}
					<a href="/app/calculator" class="underline underline-offset-4">{i18n.t('progress.age.birth_date.link')}</a>
				{/if}
			</p>
		{/if}
	</Card.Content>
</Card.Root>

{#if tiles.length}
	<section class="space-y-3">
		<dl class="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2" data-testid="result-tiles">
			{#each tiles as t (t.id)}
				<div class="border-hairline border-t pt-3">
					<dt class="text-muted-foreground text-sm">{t.label}</dt>
					<dd class="text-xl font-medium tabular-nums">{t.value}</dd>
					{#if t.note}<dd class="text-muted-foreground text-sm">{t.note}</dd>{/if}
				</div>
			{/each}
		</dl>
		{#if comp?.bmiBand}<p class="text-muted-foreground text-xs">{i18n.t('progress.bmi.note')}</p>{/if}
	</section>
{/if}

{#if comp?.targetPct && comp.leanKg && fat}
	<TargetSlider composition={comp} {units} />
{/if}

{#if photo}
	<details class="text-sm" data-testid="result-cues">
		<summary class="cursor-pointer font-medium underline-offset-4 hover:underline">{i18n.t('progress.cues')}</summary>
		<div class="text-muted-foreground mt-3 space-y-3">
			{#if photo.visualCues.length}<ul class="list-disc space-y-1 pl-5">{#each photo.visualCues as cue, i (i)}<li>{cue}</li>{/each}</ul>{/if}
			{#if photo.uncertaintyFactors.length}
				<p class="text-foreground">{i18n.t('progress.cues.uncertain')}</p>
				<ul class="list-disc space-y-1 pl-5">{#each photo.uncertaintyFactors as cue, i (i)}<li>{cue}</li>{/each}</ul>
			{/if}
			{#if light}<p>{light}</p>{/if}
			<p>{i18n.tf('progress.cues.by', photo.providerLabel, percentRange(i18n, photo))}</p>
		</div>
	</details>
{/if}

{#if row.chips.length}
	<section class="space-y-3">
		<h2 class="text-lg font-medium">{i18n.t('progress.measured')}</h2>
		<dl class="divide-hairline border-hairline divide-y border-y text-sm">
			{#each row.chips as chip (chip.key)}
				<div class="flex items-baseline justify-between gap-4 py-2">
					<dt class="text-muted-foreground">{i18n.t(chip.key)}</dt>
					<dd class="tabular-nums">
						{chip.value}
						{#if chip.delta}<span class="text-muted-foreground ml-1 text-xs">{chip.delta}</span>{/if}
						{#if chip.carried}<span class="text-muted-foreground ml-1 text-xs">({i18n.t('progress.carried')})</span>{/if}
					</dd>
				</div>
			{/each}
		</dl>
	</section>
{/if}

{#if row.photos.length}
	<section class="space-y-3" data-testid="result-photos">
		<h2 class="text-lg font-medium">{i18n.t('progress.photos')}</h2>
		<div class="grid grid-cols-3 gap-3">
			{#each row.photos as p (p.pose)}
				<a href={p.url} target="_blank" rel="noopener" class="border-hairline block overflow-hidden rounded-md border">
					<img src={p.url} alt={i18n.t(`progress.pose.${p.pose}`)} class="aspect-[3/4] w-full object-cover" loading="lazy" />
				</a>
			{/each}
		</div>
	</section>
{/if}

<p class="text-muted-foreground text-xs">{i18n.t('progress.wellness')}</p>
