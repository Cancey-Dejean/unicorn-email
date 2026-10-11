<!--
	The one action a publisher or promotion has in its current status. Approve, Reinstate and
	Restore happen at once; Suspend and Take down open the confirmation that asks for a reason.
-->
<script lang="ts">
	import { Button, type ButtonSize } from '$lib/components/ui/button/index.js';
	import type { AdminState, Subject } from './admin-state.svelte';

	let {
		state: admin,
		subject,
		size = 'sm'
	}: { state: AdminState; subject: Subject; size?: ButtonSize } = $props();
</script>

{#if subject.kind === 'publisher'}
	{@const publisher = subject.publisher}
	{#if publisher.status === 'pending'}
		<Button {size} onclick={() => admin.approve(publisher)}>Approve</Button>
	{:else if publisher.status === 'approved'}
		<Button
			{size}
			variant="outline"
			onclick={() => (admin.confirming = { kind: 'suspend', publisher })}
		>
			Suspend
		</Button>
	{:else}
		<Button {size} variant="outline" onclick={() => admin.reinstate(publisher)}>Reinstate</Button>
	{/if}
{:else}
	{@const promotion = subject.promotion}
	{#if promotion.status === 'live'}
		<Button
			{size}
			variant="outline"
			onclick={() => (admin.confirming = { kind: 'remove', promotion })}
		>
			Take down
		</Button>
	{:else}
		<Button {size} variant="outline" onclick={() => admin.restore(promotion)}>Restore</Button>
	{/if}
{/if}
