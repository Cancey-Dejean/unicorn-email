<!--
	Confirms a suspension or a takedown. The destructive button stays disabled until a reason is
	chosen; "Other" also needs a note. Shared by every option so the wording is the same.
-->
<script lang="ts">
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Dialog from '$lib/components/ui/dialog/index.js';
	import { Label } from '$lib/components/ui/label/index.js';
	import * as Select from '$lib/components/ui/select/index.js';
	import { Textarea } from '$lib/components/ui/textarea/index.js';
	import { reasons } from '$designs/mock/admin';
	import { consequences, type AdminState } from './admin-state.svelte';

	let { state: admin }: { state: AdminState } = $props();
	const pending = $derived(admin.confirming);

	let reason = $state('');
	let note = $state('');
	const ready = $derived(reason !== '' && (reason !== 'Other' || note.trim() !== ''));

	$effect(() => {
		// A fresh form each time the dialog opens.
		if (pending) [reason, note] = ['', ''];
	});
</script>

<Dialog.Root bind:open={() => pending !== null, (open) => !open && (admin.confirming = null)}>
	<Dialog.Content class="sm:max-w-md">
		{#if pending}
			<Dialog.Header>
				<Dialog.Title>
					{#if pending.kind === 'suspend'}
						Suspend {pending.publisher.publisher.name}?
					{:else}
						Take down “{pending.promotion.promotion.title}”?
					{/if}
				</Dialog.Title>
				<Dialog.Description>
					{#if pending.kind === 'remove'}
						From {pending.promotion.promotion.publisher.name}.
					{/if}
					This is what happens:
				</Dialog.Description>
			</Dialog.Header>
			<ul class="list-disc space-y-1 pl-5 text-sm">
				{#each consequences[pending.kind] as line (line)}<li>{line}</li>{/each}
			</ul>
			<div class="grid gap-2">
				<Label for="reason">Reason</Label>
				<Select.Root type="single" bind:value={reason}>
					<Select.Trigger id="reason" class="w-full" aria-required="true">
						{reason || 'Choose a reason'}
					</Select.Trigger>
					<Select.Content>
						{#each reasons as option (option)}
							<Select.Item value={option}>{option}</Select.Item>
						{/each}
					</Select.Content>
				</Select.Root>
			</div>
			<div class="grid gap-2">
				<Label for="note">Note {reason === 'Other' ? '' : '(optional)'}</Label>
				<Textarea
					id="note"
					bind:value={note}
					rows={2}
					aria-required={reason === 'Other'}
					placeholder="What you saw, for whoever reads the log later"
				/>
			</div>
			<p class="text-xs text-muted-foreground">
				The reason and your name are recorded in the audit log.
			</p>
			<Dialog.Footer>
				<Button variant="outline" onclick={() => (admin.confirming = null)}>Cancel</Button>
				<Button variant="destructive" disabled={!ready} onclick={() => admin.confirm(reason, note)}>
					{pending.kind === 'suspend' ? 'Suspend publisher' : 'Take down'}
				</Button>
			</Dialog.Footer>
		{/if}
	</Dialog.Content>
</Dialog.Root>
