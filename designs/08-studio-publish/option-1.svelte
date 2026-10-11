<!--
	08 Studio publish · Option 1: One dialog

	Mobbin references (researched through the Mobbin MCP):
	- Klaviyo — https://mobbin.com/screens/48b842e4-bad4-4daf-ab38-9262a5cdaa61
	  Taken: "Schedule or send" as one dialog over the editor, with the two choices as cards at
	  the top and the button's wording following the choice.
	- Eventbrite — https://mobbin.com/screens/c659ef6e-f76b-4dfc-8f07-34b10072b6e8
	  Taken: a final confirmation that says in one sentence how many people are about to get it.
	- Posh — https://mobbin.com/screens/d759b037-9cd4-4846-ac37-8c3e5b739297
	  Taken: after sending starts, the same surface shows progress and says you may leave.
-->
<script lang="ts">
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Dialog from '$lib/components/ui/dialog/index.js';
	import AudienceLine from './parts/audience-line.svelte';
	import CampaignStatus from './parts/campaign-status.svelte';
	import ConfirmText from './parts/confirm-text.svelte';
	import EditorBackdrop from './parts/editor-backdrop.svelte';
	import { PublishFlow } from './parts/publish-flow.svelte';
	import TestSend from './parts/test-send.svelte';
	import WhenChoice from './parts/when-choice.svelte';

	const flow = new PublishFlow();
	let open = $state(true);
	const action = $derived(flow.when === 'now' ? 'Publish now' : 'Schedule');
</script>

<EditorBackdrop {flow}>
	{#snippet publish()}
		<Button size="sm" onclick={() => (open = true)}>{flow.status ? 'Status' : 'Publish'}</Button>
	{/snippet}
</EditorBackdrop>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-md">
		{#if flow.stage === 'setup'}
			<Dialog.Header>
				<Dialog.Title>Publish this promotion</Dialog.Title>
				<Dialog.Description>Choose when it goes out.</Dialog.Description>
			</Dialog.Header>
			<WhenChoice {flow} />
			<AudienceLine {flow} />
			<TestSend {flow} />
			<Dialog.Footer>
				<Button variant="outline" onclick={() => (open = false)}>Cancel</Button>
				<Button onclick={() => flow.review()}>Continue</Button>
			</Dialog.Footer>
		{:else if flow.stage === 'confirm'}
			<Dialog.Header>
				<Dialog.Title>
					{flow.when === 'now' ? 'Publish now?' : `Schedule for ${flow.whenLabel}?`}
				</Dialog.Title>
				<Dialog.Description class="sr-only">Confirm before publishing.</Dialog.Description>
			</Dialog.Header>
			<div><ConfirmText {flow} /></div>
			<Dialog.Footer>
				<Button variant="outline" onclick={() => flow.back()}>Back</Button>
				<Button onclick={() => flow.publish()}>{action}</Button>
			</Dialog.Footer>
		{:else}
			<Dialog.Header class="sr-only">
				<Dialog.Title>Publishing status</Dialog.Title>
				<Dialog.Description>What happened after publishing.</Dialog.Description>
			</Dialog.Header>
			<CampaignStatus {flow} compact />
		{/if}
	</Dialog.Content>
</Dialog.Root>
