<!--
	Photograph a plate, correct what was read off it, and add it to today.

	The photo goes from the browser to /api/nutrition/scans, which stores
	nothing, and the plate lives here until it is added. No capture attribute on
	the input: with it a phone opens the camera and offers no way to pick a photo
	already taken.
-->
<script lang="ts">
	import CameraIcon from '@lucide/svelte/icons/camera';
	import { invalidate } from '$app/navigation';
	import { browserApi } from '#lib/api/client.js';
	import { isApiError } from '#lib/api/errors.js';
	import type { components } from '#lib/api/generated/schema.js';
	import { shrinkPhoto } from '#lib/components/khepri/progress-photo.js';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { useI18n } from '#lib/i18n/index.js';
	import { lineItem, MAX_GRAMS, MIN_GRAMS, newPlate, plateRequest, plateTotals, type Plate } from './meal-scan.js';
	import MealTotals from './MealTotals.svelte';
	import { kcal } from './numbers.js';

	let { assist }: { assist: components['schemas']['ProgressAssist'] } = $props();
	const i18n = useI18n();

	let input: HTMLInputElement | undefined = $state();
	let plate = $state<Plate | null>(null);
	let busy: '' | 'scanning' | 'adding' = $state('');
	/** Why there is nothing to add: a refusal, or a photo with no food in it. */
	let problem = $state('');
	const request = $derived(plate && plateRequest(plate));

	const said = (err: unknown, fallback: string) =>
		isApiError(err) && err.status < 500 ? (Object.values(err.fields)[0] ?? err.message) : i18n.t(fallback);

	async function scan() {
		const file = input?.files?.[0];
		if (!file || busy) return;
		busy = 'scanning';
		problem = '';
		const body = new FormData();
		// Unsupported here: send the original, the server decides.
		body.set('photo', await shrinkPhoto(file).catch(() => file));
		try {
			const { data } = await browserApi().POST('/nutrition/scans', {
				body: body as never,
				bodySerializer: (b: unknown) => b as FormData
			});
			plate = data!.estimate ? newPlate(data!.estimate) : null;
			if (!plate) problem = i18n.t(data!.kind === 'menu' ? 'nutrition.scan.menu' : 'nutrition.scan.nofood');
		} catch (err) {
			problem = said(err, 'nutrition.scan.failed');
		} finally {
			busy = '';
			// The same photo again is a change too.
			if (input) input.value = '';
		}
	}

	async function add() {
		if (!request || busy) return;
		busy = 'adding';
		problem = '';
		try {
			await browserApi().POST('/nutrition/log/estimates', { body: request });
			plate = null;
			await invalidate('north:nutrition');
		} catch (err) {
			problem = said(err, 'nutrition.scan.add.failed');
		} finally {
			busy = '';
		}
	}
</script>

{#if assist.available}
	<Card.Root class="border-hairline bg-surface" data-testid="meal-scan">
		<Card.Header>
			<Card.Title>{i18n.t('nutrition.scan.title')}</Card.Title>
			<Card.Description data-testid="meal-scan-consent">
				{i18n.tf(assist.ownProvider ? 'nutrition.scan.consent.own' : 'nutrition.scan.consent', assist.providerLabel ?? '')}
			</Card.Description>
		</Card.Header>
		<Card.Content class="space-y-4">
			<input
				bind:this={input}
				type="file"
				accept="image/*"
				class="hidden"
				aria-label={i18n.t('nutrition.scan.choose')}
				data-testid="meal-scan-photo"
				onchange={scan}
			/>
			{#if plate}
				<div data-testid="meal-scan-plate" class="space-y-4">
					<MealTotals name={plate.name} totals={plateTotals(plate)} confidence={plate.confidence} notes={plate.notes} />
					<ul class="space-y-2">
						{#each plate.lines as line (line.key)}
							{@const item = lineItem(line)}
							<li class="flex items-center gap-2 text-sm">
								<span class="min-w-0 flex-1">
									{line.estimated.name}
									<span class="text-muted-foreground block text-xs tabular-nums">{item ? kcal(item.calories) : '–'}</span>
								</span>
								<Input
									type="number"
									inputmode="numeric"
									min={MIN_GRAMS}
									max={MAX_GRAMS}
									step="1"
									class="w-24"
									bind:value={line.grams}
									aria-label={i18n.tf('nutrition.scan.grams', line.estimated.name)}
									aria-invalid={item === null}
								/>
								<span class="text-muted-foreground" aria-hidden="true">g</span>
								<Button
									type="button"
									variant="ghost"
									size="sm"
									aria-label={i18n.tf('nutrition.scan.remove', line.estimated.name)}
									onclick={() => plate && (plate.lines = plate.lines.filter((l) => l.key !== line.key))}
								>
									{i18n.t('nutrition.remove')}
								</Button>
							</li>
						{/each}
					</ul>
				</div>
			{/if}
			{#if problem}
				<Alert.Root data-testid="meal-scan-problem" role="alert">
					<Alert.Description>{problem}</Alert.Description>
				</Alert.Root>
			{/if}
			<div class="flex flex-wrap gap-2">
				{#if plate}
					<Button type="button" class="min-h-11" disabled={!request || busy !== ''} aria-busy={busy === 'adding'} onclick={add}>
						{i18n.t('nutrition.scan.add')}
					</Button>
				{/if}
				<Button
					type="button"
					variant="outline"
					class="min-h-11"
					disabled={busy !== ''}
					aria-busy={busy === 'scanning'}
					onclick={() => input?.click()}
				>
					<CameraIcon class="size-4" />
					{i18n.t(busy === 'scanning' ? 'nutrition.scan.working' : plate ? 'nutrition.scan.another' : 'nutrition.scan.choose')}
				</Button>
			</div>
		</Card.Content>
	</Card.Root>
{/if}
