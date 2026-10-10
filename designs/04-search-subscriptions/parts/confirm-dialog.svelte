<!-- Confirms a follow or unfollow, spelling out what the subscriber is agreeing to. -->
<script lang="ts">
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Dialog from '$lib/components/ui/dialog/index.js';
	import PublisherAvatar from './publisher-avatar.svelte';
	import {
		followConsent,
		followerCount,
		unfollowNote,
		type PublishersState
	} from './publishers-state.svelte';

	let { state: publishers }: { state: PublishersState } = $props();
	const pending = $derived(publishers.confirming);
</script>

<Dialog.Root bind:open={() => pending !== null, (open) => !open && (publishers.confirming = null)}>
	<Dialog.Content class="sm:max-w-md">
		{#if pending}
			<Dialog.Header>
				<Dialog.Title>
					{pending.action === 'follow' ? 'Follow' : 'Unfollow'}
					{pending.publisher.name}?
				</Dialog.Title>
				<Dialog.Description>
					{pending.action === 'follow' ? followConsent(pending.publisher.name) : unfollowNote}
				</Dialog.Description>
			</Dialog.Header>
			<div class="flex items-center gap-3 rounded-lg border p-3 text-sm">
				<PublisherAvatar publisher={pending.publisher} class="size-10" />
				<div class="min-w-0">
					<PublisherAvatar publisher={pending.publisher} class="hidden" showName />
					<p class="text-muted-foreground">
						{pending.publisher.category} · {followerCount(pending.publisher)} · {pending.publisher
							.cadence}
					</p>
				</div>
			</div>
			{#if pending.action === 'follow'}
				<p class="text-xs text-muted-foreground">{unfollowNote}</p>
			{/if}
			<Dialog.Footer>
				<Button variant="outline" onclick={() => (publishers.confirming = null)}>Cancel</Button>
				<Button
					variant={pending.action === 'follow' ? 'default' : 'destructive'}
					onclick={() => publishers.confirm()}
				>
					{pending.action === 'follow' ? 'Follow' : 'Unfollow'}
				</Button>
			</Dialog.Footer>
		{/if}
	</Dialog.Content>
</Dialog.Root>
