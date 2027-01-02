<!--
	One pose: the last check's photo to match, then the new one. What the new
	one shows is painted by the same code that makes the copies that are sent,
	so the hidden face here is the hidden face there. The box is moved by
	dragging (by a finger or a pen, after a short hold), by the arrow keys or
	the four arrow buttons, and sized by the two buttons (or + and −).
-->
<script lang="ts">
	import ArrowDownIcon from '@lucide/svelte/icons/arrow-down';
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import ArrowUpIcon from '@lucide/svelte/icons/arrow-up';
	import CameraIcon from '@lucide/svelte/icons/camera';
	import MinusIcon from '@lucide/svelte/icons/minus';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import { Button } from '#lib/components/ui/button/index.js';
	import { loadPhoto, paintPhoto, READ_SIDE } from '#lib/components/khepri/progress-photo.js';
	import { useI18n } from '#lib/i18n/index.js';
	import { moveBox, sizeBox, startBoxFor, type Box } from './face-box.js';
	import type { Photo, Pose } from './view.js';

	let {
		pose,
		source = $bindable(),
		box = $bindable(),
		hideFace,
		last,
		note
	}: {
		pose: Pose;
		/** The chosen photo, upright, in memory only. */
		source: HTMLCanvasElement | null;
		box: Box;
		hideFace: boolean;
		last: Photo | undefined;
		/** "required", "recommended" or "optional", in words. */
		note: string;
	} = $props();

	const i18n = useI18n();
	let busy = $state(false);
	let failed = $state(false);
	let preview: HTMLCanvasElement | undefined = $state();
	let input: HTMLInputElement | undefined = $state();

	$effect(() => {
		if (preview && source) paintPhoto(preview, source, hideFace ? box : null, READ_SIDE);
	});

	async function pick() {
		const file = input?.files?.[0];
		if (!file) return;
		busy = true;
		failed = false;
		try {
			const photo = await loadPhoto(file);
			source = photo;
			box = startBoxFor(photo.width, photo.height);
		} catch {
			failed = true;
		} finally {
			busy = false;
			// The same file can be chosen again after a retake.
			if (input) input.value = '';
		}
	}

	// A finger or a pen has to rest on the box before it moves: a swipe that
	// starts on it scrolls the page, and must not slide the box off the face.
	const HOLD_MS = 250;
	const SLOP = 10;
	let grabbed = $state<{ x: number; y: number } | null>(null);
	let pressed: { x: number; y: number } | null = null;
	let hold: ReturnType<typeof setTimeout> | undefined;
	function grab(event: PointerEvent) {
		if (!event.isPrimary) return;
		drop();
		const at = { x: event.clientX, y: event.clientY };
		if (event.pointerType === 'mouse') {
			(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
			grabbed = at;
			return;
		}
		pressed = at;
		hold = setTimeout(() => (grabbed = at), HOLD_MS);
	}
	function drag(event: PointerEvent) {
		if (!event.isPrimary) return;
		// The button was let go while the box was not there to hear of it.
		if (event.pointerType === 'mouse' && event.buttons === 0) drop();
		if (!grabbed && pressed && Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y) > SLOP) drop();
		if (!grabbed || !preview) return;
		const shown = preview.getBoundingClientRect();
		box = moveBox(box, (event.clientX - grabbed.x) / shown.width, (event.clientY - grabbed.y) / shown.height);
		grabbed = { x: event.clientX, y: event.clientY };
	}
	function drop() {
		clearTimeout(hold);
		pressed = null;
		grabbed = null;
	}
	$effect(() => () => clearTimeout(hold));

	/** While the box is held, the finger moves it and not the page. */
	function keepPage(event: TouchEvent) {
		if (grabbed && event.cancelable) event.preventDefault();
	}
	/** Svelte's own touch handlers are passive, and a passive one cannot hold the page. */
	function holdsPage(node: HTMLElement) {
		node.addEventListener('touchmove', keepPage, { passive: false });
		return () => node.removeEventListener('touchmove', keepPage);
	}

	const STEP = 0.02;
	const keys: Record<string, (b: Box) => Box> = {
		ArrowLeft: (b) => moveBox(b, -STEP, 0),
		ArrowRight: (b) => moveBox(b, STEP, 0),
		ArrowUp: (b) => moveBox(b, 0, -STEP),
		ArrowDown: (b) => moveBox(b, 0, STEP),
		'+': (b) => sizeBox(b, 1.15),
		'=': (b) => sizeBox(b, 1.15),
		'-': (b) => sizeBox(b, 1 / 1.15)
	};
	// Without these, somebody on a phone could only hold and drag.
	const nudges = [
		{ name: 'left', icon: ArrowLeftIcon, x: -0.04, y: 0 },
		{ name: 'right', icon: ArrowRightIcon, x: 0.04, y: 0 },
		{ name: 'up', icon: ArrowUpIcon, x: 0, y: -0.04 },
		{ name: 'down', icon: ArrowDownIcon, x: 0, y: 0.04 }
	] as const;
	function key(event: KeyboardEvent) {
		const act = keys[event.key];
		if (!act) return;
		event.preventDefault();
		box = act(box);
	}
</script>

<div class="space-y-2" data-testid="pose-{pose}">
	<p class="flex items-baseline justify-between gap-2 text-sm font-medium">
		{i18n.t(`progress.pose.${pose}`)}
		<span class="text-muted-foreground text-xs font-normal">{note}</span>
	</p>

	{#if source}
		<div class="border-hairline relative overflow-hidden rounded-md border">
			<canvas bind:this={preview} class="block h-auto w-full">{i18n.tf('progress.photo.preview', i18n.t(`progress.pose.${pose}`))}</canvas>
			{#if hideFace}
				<!-- A move target, not a button: pressing it does nothing, so it is a labelled group that takes the arrow keys. -->
				<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
				<div
					class="border-background outline-foreground focus-visible:ring-ring absolute cursor-move rounded-sm border-2 select-none [-webkit-touch-callout:none] outline-2 focus-visible:ring-4"
					class:ring-4={grabbed}
					{@attach holdsPage}
					style:left="{box.x * 100}%"
					style:top="{box.y * 100}%"
					style:width="{box.w * 100}%"
					style:height="{box.h * 100}%"
					role="group"
					tabindex="0"
					aria-label={i18n.t('progress.face.box')}
					aria-describedby="face-help"
					onpointerdown={grab}
					onpointermove={drag}
					onpointerup={drop}
					onpointercancel={drop}
					onlostpointercapture={drop}
					oncontextmenu={(event) => event.preventDefault()}
					onkeydown={key}
					data-testid="face-box"
				></div>
			{/if}
		</div>
		<div class="flex flex-wrap items-center gap-1">
			<Button type="button" variant="outline" size="sm" onclick={() => input?.click()}>{i18n.t('progress.photo.change')}</Button>
			<Button type="button" variant="ghost" size="sm" onclick={() => (source = null)} data-testid="photo-remove-{pose}">{i18n.t('progress.photo.remove')}</Button>
			{#if hideFace}
				<span class="-ml-2 flex flex-wrap">
					<Button type="button" variant="ghost" size="icon" aria-label={i18n.t('progress.face.smaller')} onclick={() => (box = sizeBox(box, 1 / 1.15))}>
						<MinusIcon class="size-4" />
					</Button>
					<Button type="button" variant="ghost" size="icon" aria-label={i18n.t('progress.face.bigger')} onclick={() => (box = sizeBox(box, 1.15))}>
						<PlusIcon class="size-4" />
					</Button>
					{#each nudges as nudge (nudge.name)}
						<Button type="button" variant="ghost" size="icon" aria-label={i18n.t(`progress.face.${nudge.name}`)} onclick={() => (box = moveBox(box, nudge.x, nudge.y))}>
							<nudge.icon class="size-4" />
						</Button>
					{/each}
				</span>
			{/if}
		</div>
	{:else}
		<div class={['grid gap-2', last && 'grid-cols-2']}>
			{#if last}
				<figure class="space-y-1">
					<img src={last.url} alt={i18n.t('progress.last')} class="border-hairline aspect-[3/4] w-full rounded-md border object-cover" loading="lazy" />
					<figcaption class="text-muted-foreground text-xs">{i18n.t('progress.last')}</figcaption>
				</figure>
			{/if}
			<label
				for="photo-{pose}"
				class="border-input hover:border-signal has-focus-visible:ring-ring bg-surface flex aspect-[3/4] cursor-pointer flex-col items-center justify-center gap-3 rounded-md border border-dashed p-2 text-center transition-colors has-focus-visible:ring-2"
			>
				<svg viewBox="0 0 60 104" class="text-muted-foreground h-20 fill-none stroke-current" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
					<circle cx="30" cy="12" r="7" />
					{#if pose === 'side'}
						<path d="M28 23h6c4 0 6 4 6 9 0 6-2 11-2 16 0 4 2 8 2 14l-3 35h-8l-1-32c-2-5-3-10-3-16v-19c0-4 1-7 3-7z" /><path d="M31 28v24" />
					{:else}
						<path d="M22 23h16c4 0 6 3 6 7v22h-4V35h-2v20l2 42h-6l-4-32-4 32h-6l2-42V35h-2v17h-4V30c0-4 2-7 6-7z" />
						{#if pose === 'back'}<path d="M30 24v26" stroke-dasharray="2 3" />{/if}
					{/if}
				</svg>
				<span class="flex items-center gap-1.5 text-xs">
					<CameraIcon class="size-4" />{busy ? i18n.t('progress.photo.preparing') : i18n.t('progress.photo.add')}
				</span>
			</label>
		</div>
	{/if}
	<!-- No capture attribute: with one, a phone opens its camera and never offers the library. -->
	<input bind:this={input} id="photo-{pose}" type="file" accept="image/*" class="sr-only" tabindex={source ? -1 : 0} onchange={pick} />
	{#if failed}<p class="text-destructive text-sm" role="alert">{i18n.t('progress.photo.unreadable')}</p>{/if}
</div>
