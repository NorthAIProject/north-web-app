<!--
	A new check in two steps: numbers, then photos. The photos stay in this
	page's memory until someone presses a button that sends them.

	Reading and saving are two calls. The reading is asked for first, and the
	save then names it by id, so a save that fails does not pay for the photos
	to be read again. Anything that would change the reading drops it.
-->
<script lang="ts">
	import { tick } from 'svelte';
	import { goto } from '$app/navigation';
	import CircleAlertIcon from '@lucide/svelte/icons/circle-alert';
	import LockIcon from '@lucide/svelte/icons/lock';
	import { isApiError } from '#lib/api/errors.js';
	import { KEEP_SIDE, photoFile, READ_SIDE } from '#lib/components/khepri/progress-photo.js';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { focusFirstInvalid } from '#lib/components/ui/field-message/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { Switch } from '#lib/components/ui/switch/index.js';
	import * as ToggleGroup from '#lib/components/ui/toggle-group/index.js';
	import { useI18n } from '#lib/i18n/index.js';
	import { readBodyFat, saveCheck, type BodyFatResult, type PhotoFiles } from './api.js';
	import type { Profile } from './bodycomp.js';
	import { startBox, type Box } from './face-box.js';
	import { bodyFatSetup, checkRequest, emptyValues, readValues, splitErrors, type Errors } from './form.js';
	import NumbersStep from './NumbersStep.svelte';
	import PhotoSlot from './PhotoSlot.svelte';
	import { openText, poses, type Photo, type Pose, type Units } from './view.js';

	let {
		today,
		units,
		known,
		profile: startProfile,
		ageGate,
		reader,
		consentNeeded,
		last
	}: {
		today: string;
		units: Units;
		known: { weightKg?: number; heightCm?: number };
		/** The equation used last time. */
		profile: Profile;
		ageGate: '' | 'birth_date' | 'under_18';
		/** Who would read the photos, or null when nobody may: then photos can only be kept. */
		reader: { label: string; own: boolean } | null;
		/** Photos could be read if the person allowed AI data sharing. */
		consentNeeded: boolean;
		last: Photo[];
	} = $props();

	const i18n = useI18n();
	const tr = (msg: string) => (i18n.has(msg) ? i18n.t(msg) : msg);

	let values = $state(emptyValues());
	// A starting value only: a choice made here is not overwritten by a reload of the page's data.
	// svelte-ignore state_referenced_locally
	let profile = $state<Profile>(startProfile);
	let measuredOn = $state('');

	let step = $state<1 | 2>(1);
	let pose = $state<'relaxed' | 'flexed'>('relaxed');
	let hideFace = $state(true);
	let keep = $state(false);
	let sources = $state.raw<Record<Pose, HTMLCanvasElement | null>>({ front: null, side: null, back: null });
	let boxes = $state.raw<Record<Pose, Box>>({ front: startBox, side: startBox, back: startBox });

	let numberErrors = $state<Errors>({});
	let photoErrors = $state<string[]>([]);
	let busy = $state<'' | 'reading' | 'saving'>('');
	let rejected = $state.raw<BodyFatResult | null>(null);
	let held: { key: string; id: string } | null = null;
	let root: HTMLElement | undefined = $state();

	const chosen = $derived(poses.map((p) => p.name).filter((p) => sources[p]));
	const readable = $derived(!!sources.front || !!sources.side);

	/** Copies of the chosen photos, faces hidden. A back photo has a box too: a head can be turned to a mirror. */
	async function files(side: number): Promise<PhotoFiles> {
		const out: PhotoFiles = {};
		for (const p of chosen) out[p] = await photoFile(sources[p]!, hideFace ? boxes[p] : null, side, p);
		return out;
	}

	async function toStep(to: 1 | 2) {
		step = to;
		await tick();
		const heading = root?.querySelector<HTMLElement>('h2');
		heading?.focus();
		// Safari on a phone focuses it without bringing it into view.
		heading?.scrollIntoView({ block: 'center' });
	}

	async function showErrors(errors: Errors) {
		const split = splitErrors(errors);
		numberErrors = split.numbers;
		photoErrors = Object.values(split.photos);
		if (Object.keys(split.numbers).length === 0) return;
		step = 1;
		await tick();
		if (root) focusFirstInvalid(root);
	}

	async function next() {
		const { errors } = readValues(values, profile, units);
		await showErrors(errors);
		if (Object.keys(errors).length === 0) await toStep(2);
	}

	/** Reads the photos unless the reading in hand is still of these photos and numbers. False when there is nothing to save with. */
	async function read(numbers: ReturnType<typeof readValues>['numbers']): Promise<boolean> {
		const setup = bodyFatSetup(numbers, profile, pose, known);
		const key = JSON.stringify([setup, hideFace, chosen.map((p) => [p, serial(sources[p]!), boxes[p]])]);
		if (held?.key === key) return true;
		held = null;
		busy = 'reading';
		const result = await readBodyFat(setup, await files(READ_SIDE));
		if (!result.estimate) {
			rejected = result;
			// The photos take focus again before the refusal among them is given it.
			busy = '';
			await tick();
			root?.querySelector<HTMLElement>('[data-testid="photo-rejected"]')?.focus();
			return false;
		}
		held = { key, id: result.estimate.id };
		return true;
	}

	// Two photos never count as the same one, even from the same file.
	const serials = new WeakMap<HTMLCanvasElement, number>();
	let lastSerial = 0;
	function serial(c: HTMLCanvasElement): number {
		if (!serials.has(c)) serials.set(c, ++lastSerial);
		return serials.get(c)!;
	}

	/**
	 * numbers: the numbers alone. photos: the numbers and the photos to keep.
	 * estimate: has the photos read first, and keeps them only if asked to.
	 */
	async function save(what: 'numbers' | 'photos' | 'estimate') {
		if (busy) return;
		const { numbers, errors } = readValues(values, profile, units);
		// A reading belongs to the day it was made, so it is not paid for when the check is for another.
		if (what === 'estimate' && measuredOn && measuredOn !== today) errors.measured_on = 'progress.read.today';
		await showErrors(errors);
		if (Object.keys(errors).length) return;
		rejected = null;
		try {
			if (what === 'estimate' && !(await read(numbers))) return;
			busy = 'saving';
			const withPhotos = what === 'photos' || (what === 'estimate' && keep);
			const id = await saveCheck(
				checkRequest({
					measuredOn,
					numbers,
					profile,
					// A pose belongs to photos; on a check without any it would only move it to another trend.
					poseState: what === 'numbers' || chosen.length === 0 ? undefined : pose,
					photoEstimateId: what === 'estimate' ? held?.id : undefined
				}),
				withPhotos ? await files(KEEP_SIDE) : {}
			);
			await goto(`/app/progress/${id}`);
		} catch (err) {
			await explain(err);
		} finally {
			busy = '';
		}
	}

	async function explain(err: unknown) {
		const reading = busy === 'reading';
		busy = '';
		if (!isApiError(err)) {
			photoErrors = [i18n.t('progress.error')];
			return;
		}
		if (err.status === 422 && Object.keys(err.fields).length) {
			if (err.fields.photo_estimate_id) held = null;
			await showErrors(err.fields);
			return;
		}
		// A limit and a missing consent come with their own sentence; anything else says what still works.
		const said = err.status === 429 || err.code === 'ai_consent_required';
		photoErrors = [said ? err.message : i18n.t(reading ? 'progress.read.failed' : 'progress.error')];
	}

	function retake() {
		sources = { front: null, side: null, back: null };
		rejected = null;
		held = null;
	}

	const noteFor = (p: (typeof poses)[number]) =>
		i18n.t(reader ? (p.name === 'front' ? 'progress.photo.best' : 'progress.photo.helps') : p.required ? 'progress.photo.comparing' : 'progress.photo.optional');
</script>

<div bind:this={root} class="space-y-6" data-testid="progress-form">
	<div class="flex items-baseline justify-between gap-4">
		<h2 class="text-lg font-medium outline-none" tabindex="-1">{i18n.t(step === 1 ? 'progress.step.numbers' : 'progress.step.photos')}</h2>
		<p class="text-muted-foreground text-sm tabular-nums">{i18n.tf('progress.step', step, 2)}</p>
	</div>

	{#if step === 1}
		<NumbersStep bind:values bind:measuredOn bind:profile {today} {units} {known} {ageGate} errors={numberErrors} />
	{:else}
		<!-- Fixed while they are being sent, so the estimate and the kept photos are of the same ones. -->
		<div class="space-y-6" data-testid="progress-photos" inert={!!busy}>
			<div class="space-y-2">
				<p id="pose-label" class="text-sm font-medium">{i18n.t('progress.posestate')}</p>
				<ToggleGroup.Root
					type="single"
					variant="outline"
					value={pose}
					onValueChange={(v: string) => {
						if (v) pose = v as typeof pose;
					}}
					aria-labelledby="pose-label"
				>
					<ToggleGroup.Item value="relaxed" class="min-h-11 px-4 sm:min-h-9">{i18n.t('progress.posestate.relaxed')}</ToggleGroup.Item>
					<ToggleGroup.Item value="flexed" class="min-h-11 px-4 sm:min-h-9">{i18n.t('progress.posestate.flexed')}</ToggleGroup.Item>
				</ToggleGroup.Root>
				<p class="text-muted-foreground text-sm">{i18n.t('progress.posestate.help')}</p>
			</div>

			<div class="grid grid-cols-[repeat(auto-fit,minmax(min(9rem,100%),1fr))] gap-x-4 gap-y-6 sm:grid-cols-3 sm:gap-x-6">
				{#each poses as p (p.name)}
					<PhotoSlot
						pose={p.name}
						bind:source={() => sources[p.name], (v) => {
							sources = { ...sources, [p.name]: v };
							// Other photos, so what was said about the last ones no longer holds.
							rejected = null;
						}}
						bind:box={() => boxes[p.name], (v) => (boxes = { ...boxes, [p.name]: v })}
						{hideFace}
						last={last.find((x) => x.pose === p.name)}
						note={noteFor(p)}
					/>
				{/each}
			</div>

			<ul class="text-muted-foreground list-disc space-y-1 pl-5 text-sm">
				{#each ['light', 'distance', 'clothes', 'same'] as tip (tip)}<li>{i18n.t(`progress.tip.${tip}`)}</li>{/each}
			</ul>

			<div class="border-hairline divide-hairline divide-y border-y">
				<div class="flex items-start justify-between gap-4 py-3">
					<div class="space-y-1">
						<Label for="hide-face">{i18n.t('progress.face.hide')}</Label>
						<p id="face-help" class="text-muted-foreground text-sm">{i18n.t('progress.face.help')}</p>
					</div>
					<Switch id="hide-face" bind:checked={hideFace} aria-describedby="face-help" />
				</div>
				{#if reader}
					<div class="flex items-start justify-between gap-4 py-3">
						<div class="space-y-1">
							<Label for="keep-photos">{i18n.t('progress.keep')}</Label>
							<p id="keep-help" class="text-muted-foreground text-sm">{i18n.t(keep ? 'progress.keep.on' : 'progress.keep.off')}</p>
						</div>
						<Switch id="keep-photos" bind:checked={keep} aria-describedby="keep-help" />
					</div>
				{/if}
			</div>

			{#if reader}
				<p class="text-muted-foreground text-sm" data-testid="progress-consent">
					{i18n.tf(reader.own ? 'progress.read.consent.own' : 'progress.read.consent', reader.label)}
				</p>
			{:else}
				<p class="text-muted-foreground flex items-start gap-2 text-sm" data-testid="progress-kept-note">
					<LockIcon class="mt-0.5 size-4 shrink-0" />{i18n.t('progress.photos.kept')}
				</p>
				{#if consentNeeded}
					<p class="text-muted-foreground text-sm" data-testid="progress-consent-needed">
						{i18n.t('progress.read.consent_needed')}
						<a href="/app/settings#ai-data-sharing" class="underline underline-offset-4">{i18n.t('progress.read.consent_needed.link')}</a>
					</p>
				{/if}
			{/if}

			{#if rejected}
				<Alert.Root tabindex={-1} data-testid="photo-rejected">
					<CircleAlertIcon class="text-warning!" />
					<Alert.Title class="line-clamp-none">{i18n.t('progress.rejected.title')}</Alert.Title>
					<Alert.Description class="space-y-3">
						<p>{i18n.t('progress.rejected.body')}</p>
						{#if rejected.rejectionReasons.length}
							<ul class="list-disc pl-5">
								{#each [...new Set(rejected.rejectionReasons.map((r) => openText(i18n, 'progress.rejected', r, i18n.t('progress.rejected.other'))))] as reason (reason)}
									<li>{reason}</li>
								{/each}
							</ul>
						{/if}
						{#if rejected.retakeTips.length}
							<p class="text-foreground font-medium">{i18n.t('progress.rejected.tips')}</p>
							<ul class="list-disc pl-5">{#each rejected.retakeTips as tip, i (i)}<li>{tip}</li>{/each}</ul>
						{/if}
						<div class="flex flex-wrap gap-2">
							<Button type="button" size="sm" onclick={retake}>{i18n.t('progress.rejected.retake')}</Button>
							<Button type="button" size="sm" variant="outline" onclick={() => save('numbers')} data-testid="use-tape-only">{i18n.t('progress.rejected.tape')}</Button>
						</div>
					</Alert.Description>
				</Alert.Root>
			{/if}
		</div>
	{/if}

	{#if photoErrors.length}
		<div role="alert" class="text-destructive space-y-1 text-sm" data-testid="progress-errors">
			{#each photoErrors as message, i (i)}<p>{tr(message)}</p>{/each}
		</div>
	{/if}

	<div class="flex flex-wrap items-center gap-2">
		{#if step === 1}
			<Button type="button" onclick={next} disabled={!!busy} data-testid="progress-next">{i18n.t('progress.step.next')}</Button>
			<Button type="button" variant="outline" onclick={() => save('numbers')} disabled={!!busy} data-testid="progress-save">
				{busy ? i18n.t('progress.saving') : i18n.t('progress.save.numbers')}
			</Button>
		{:else}
			{#if rejected}
				<!-- The refusal above holds the two ways on. -->
			{:else if reader}
				<Button type="button" onclick={() => save('estimate')} disabled={!!busy || !readable} data-testid="progress-read">
					{busy === 'reading' ? i18n.t('progress.read.working') : busy ? i18n.t('progress.saving') : i18n.t('progress.read')}
				</Button>
				<Button type="button" variant="outline" onclick={() => save(keep ? 'photos' : 'numbers')} disabled={!!busy} data-testid="progress-save">
					{i18n.t(keep && chosen.length ? 'progress.save.unread' : 'progress.save.numbers')}
				</Button>
			{:else}
				<Button type="button" onclick={() => save('photos')} disabled={!!busy} data-testid="progress-save">
					{busy ? i18n.t('progress.saving') : i18n.t('progress.save')}
				</Button>
			{/if}
			<Button type="button" variant="ghost" onclick={() => toStep(1)} disabled={!!busy}>{i18n.t('progress.step.back')}</Button>
		{/if}
	</div>
	<p class="text-muted-foreground text-xs">{i18n.t('progress.wellness')}</p>
</div>
