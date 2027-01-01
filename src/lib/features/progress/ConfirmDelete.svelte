<!-- A delete that asks first: the trigger, the question and the form that posts the answer. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { enhance } from '$app/forms';
	import { Button, buttonVariants, type ButtonSize, type ButtonVariant } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { useI18n } from '#lib/i18n/index.js';

	let {
		action,
		id = '',
		title,
		body,
		label,
		ariaLabel,
		variant = 'ghost',
		size = 'sm',
		children
	}: {
		action: string;
		id?: string;
		title: string;
		body: string;
		/** The confirming button. */
		label: string;
		ariaLabel?: string;
		variant?: ButtonVariant;
		size?: ButtonSize;
		children: Snippet;
	} = $props();

	const i18n = useI18n();
	let open = $state(false);
	let busy = $state(false);
</script>

<Dialog.Root bind:open>
	<Dialog.Trigger class={buttonVariants({ variant, size })} aria-label={ariaLabel}>{@render children()}</Dialog.Trigger>
	<Dialog.Content class="sm:max-w-sm">
		<Dialog.Header>
			<Dialog.Title>{title}</Dialog.Title>
			<Dialog.Description>{body}</Dialog.Description>
		</Dialog.Header>
		<Dialog.Footer>
			<Dialog.Close class={buttonVariants({ variant: 'outline' })}>{i18n.t('progress.cancel')}</Dialog.Close>
			<form
				method="post"
				{action}
				use:enhance={() => {
					busy = true;
					return async ({ update }) => {
						busy = false;
						open = false;
						await update();
					};
				}}
			>
				{#if id}<input type="hidden" name="id" value={id} />{/if}
				<Button type="submit" variant="destructive" disabled={busy}>{label}</Button>
			</form>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
