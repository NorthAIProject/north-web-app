<!--
	Step 1: the numbers. Every one is optional. The line under them is worked
	out here as they are typed; the saved result comes from the API.
-->
<script lang="ts">
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { FieldMessage, describedBy } from '#lib/components/ui/field-message/index.js';
	import * as ToggleGroup from '#lib/components/ui/toggle-group/index.js';
	import { useI18n } from '#lib/i18n/index.js';
	import { lengthUnit, massUnit } from '#lib/units.js';
	import { profiles, tapeRange, type Profile } from './bodycomp.js';
	import { boundsIn, fields, layout, liveLine, toField, type Errors, type FieldName, type Values } from './form.js';
	import { percentRange, type Units } from './view.js';

	let {
		values = $bindable(),
		measuredOn = $bindable(),
		profile = $bindable(),
		today,
		units,
		known,
		ageGate,
		errors
	}: {
		values: Values;
		measuredOn: string;
		profile: Profile;
		today: string;
		units: Units;
		/** The weight and height on file, used while those fields are blank. */
		known: { weightKg?: number; heightCm?: number };
		/** Why there is no body fat for this person, or ''. */
		ageGate: '' | 'birth_date' | 'under_18';
		errors: Errors;
	} = $props();

	const i18n = useI18n();
	const tr = (msg: string | undefined) => (msg && i18n.has(msg) ? i18n.t(msg) : msg);

	const groups = $derived(layout(profile));
	const line = $derived(liveLine(values, profile, units, { ...known, adult: ageGate === '' }));
	// Opened by hand, it stays open while a number in it is cleared; a number or a refusal inside opens it.
	let opened = $state(false);
	const moreOpen = $derived(opened || groups.more.some((n) => values[n] !== '' || errors[byName(n).field]));

	const byName = (name: FieldName) => fields.find((f) => f.name === name)!;
	/** A refusal in words; one about size names the bounds in the unit on screen. */
	function refusal(f: (typeof fields)[number]): string | undefined {
		const msg = errors[f.field];
		if (msg !== 'progress.error.range') return tr(msg);
		const { low, high } = boundsIn(f, units);
		return i18n.tf(msg, i18n.decimal(low, 0), i18n.decimal(high, 0));
	}
	const onFile = (name: FieldName) =>
		name === 'weight' && known.weightKg
			? toField('mass', known.weightKg, units)
			: name === 'height' && known.heightCm
				? toField('length', known.heightCm, units)
				: undefined;
</script>

{#snippet number(name: FieldName)}
	{@const f = byName(name)}
	{@const help = i18n.has(`${f.key}.help`) ? i18n.t(`${f.key}.help`) : ''}
	<div class="space-y-2">
		<Label for="m_{name}">
			{i18n.t(f.key)}
			<span class="text-muted-foreground font-normal">({f.kind === 'mass' ? massUnit(units) : lengthUnit(units)})</span>
		</Label>
		<Input
			id="m_{name}"
			bind:value={values[name]}
			placeholder={onFile(name)}
			inputmode="decimal"
			autocomplete="off"
			aria-invalid={errors[f.field] ? 'true' : undefined}
			aria-describedby={describedBy(`m_${name}`, errors[f.field], help)}
		/>
		<FieldMessage id="m_{name}" error={refusal(f)} hint={help} />
	</div>
{/snippet}

<div class="space-y-6" data-testid="progress-numbers">
	<div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
		<div class="space-y-2">
			<!-- Drawn by Safari itself, a date field runs off a phone's page. -->
			<Label for="measured_on">{i18n.t('progress.date')}</Label>
			<Input
				id="measured_on"
				class="appearance-none [&::-webkit-date-and-time-value]:text-left"
				type="date"
				value={measuredOn || today}
				oninput={(e) => (measuredOn = e.currentTarget.value)}
				max={today}
				aria-invalid={errors.measured_on ? 'true' : undefined}
				aria-describedby={describedBy('measured_on', errors.measured_on)}
			/>
			<FieldMessage id="measured_on" error={tr(errors.measured_on)} />
		</div>
		{#each groups.body as name (name)}{@render number(name)}{/each}
	</div>

	<div class="space-y-4">
		<div class="space-y-2">
			<p id="equation-label" class="text-sm font-medium">{i18n.t('progress.equation')}</p>
			<ToggleGroup.Root
				type="single"
				variant="outline"
				class="max-w-full flex-wrap"
				value={profile}
				onValueChange={(v: string) => (profile = v as Profile)}
				aria-labelledby="equation-label"
				aria-describedby="equation-help"
			>
				{#each profiles as p (p)}
					<ToggleGroup.Item value={p} class="min-h-11 px-4 sm:min-h-9" data-testid="equation-{p}">{i18n.t(`progress.equation.${p}`)}</ToggleGroup.Item>
				{/each}
			</ToggleGroup.Root>
			<p id="equation-help" class="text-muted-foreground text-sm">{i18n.t('progress.equation.help')}</p>
			{#if errors.equation_profile}<p class="text-destructive text-sm" role="alert">{errors.equation_profile}</p>{/if}
		</div>
		<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
			{#each groups.tape as name (name)}{@render number(name)}{/each}
		</div>
	</div>

	<details open={moreOpen} ontoggle={(e) => (opened = e.currentTarget.open)}>
		<summary class="cursor-pointer text-sm font-medium underline-offset-4 hover:underline" data-testid="more-measurements">{i18n.t('progress.more')}</summary>
		<p class="text-muted-foreground mt-1 text-sm">{i18n.t('progress.more.help')}</p>
		<div class="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
			{#each groups.more as name (name)}{@render number(name)}{/each}
		</div>
	</details>

	{#if line.bmi != null || line.waistToHeight != null || line.tapePct != null}
		<p class="bg-secondary flex flex-wrap gap-x-5 gap-y-1 rounded-md px-3 py-2 text-sm tabular-nums" role="status" data-testid="progress-live">
			{#if line.bmi != null}<span>{i18n.t('progress.bmi')} {i18n.decimal(line.bmi, 1)}</span>{/if}
			{#if line.waistToHeight != null}<span>{i18n.t('progress.whtr')} {i18n.decimal(line.waistToHeight, 2)}</span>{/if}
			{#if line.tapePct != null}<span>{i18n.tf('progress.live.tape', percentRange(i18n, tapeRange(line.tapePct, profile)))}</span>{/if}
		</p>
	{/if}

	{#if ageGate === 'birth_date'}
		<p class="text-muted-foreground text-sm" data-testid="age-gate">
			{i18n.t('progress.age.birth_date')}
			<a href="/app/calculator" class="underline underline-offset-4">{i18n.t('progress.age.birth_date.link')}</a>
		</p>
	{:else if ageGate === 'under_18'}
		<p class="text-muted-foreground text-sm" data-testid="age-gate">{i18n.t('progress.age.under_18')}</p>
	{/if}
</div>
