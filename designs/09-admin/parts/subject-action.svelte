<!--
	The one action a publisher or promotion has in its current status. Approve, Reinstate and
	Restore happen at once; Suspend and Take down open the confirmation that asks for a reason.

	It is one button whose label changes, so keyboard focus stays on it after the action.
-->
<script lang="ts">
	import { Button, type ButtonSize } from '$lib/components/ui/button/index.js';
	import type { AdminState, Subject } from './admin-state.svelte';

	let {
		state: admin,
		subject,
		size = 'sm'
	}: { state: AdminState; subject: Subject; size?: ButtonSize } = $props();

	const action = $derived.by(() => {
		if (subject.kind === 'publisher') {
			const publisher = subject.publisher;
			if (publisher.status === 'pending')
				return { label: 'Approve', primary: true, run: () => admin.approve(publisher) };
			if (publisher.status === 'approved')
				return {
					label: 'Suspend',
					run: () => (admin.confirming = { kind: 'suspend', publisher })
				};
			return { label: 'Reinstate', run: () => admin.reinstate(publisher) };
		}
		const promotion = subject.promotion;
		if (promotion.status === 'live')
			return { label: 'Take down', run: () => (admin.confirming = { kind: 'remove', promotion }) };
		return { label: 'Restore', run: () => admin.restore(promotion) };
	});
</script>

<Button {size} variant={action.primary ? 'default' : 'outline'} onclick={action.run}>
	{action.label}
</Button>
