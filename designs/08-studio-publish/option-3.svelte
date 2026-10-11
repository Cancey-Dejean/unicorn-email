<!--
	08 Studio publish · Option 3: Stay in the editor

	Continues the Publish panel chosen for the editor (07), so publishing never leaves the screen.

	Mobbin references (researched through the Mobbin MCP):
	- Lovable — https://mobbin.com/screens/ffab5d4d-65c1-420f-befc-05fd2e9bb2de
	  Taken: everything about publishing lives in the small panel under the Publish button.
	- Wix — https://mobbin.com/screens/b778c7a8-0471-432c-b25e-8cdf0d10576d
	  Taken: a short, plain message once it is queued, saying it is on its way.
	- Podia — https://mobbin.com/screens/6549a154-7e9b-415f-a86f-caedaa9cb0b2
	  Taken: the sent count shown as "x of y" beside the status.
-->
<script lang="ts">
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Popover from '$lib/components/ui/popover/index.js';
	import { formatCount } from '$designs/mock/studio';
	import StatusBadge from '$designs/06-studio-lists/parts/status-badge.svelte';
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
		<Popover.Root bind:open>
			<Popover.Trigger>
				{#snippet child({ props })}
					<Button {...props} size="sm">{flow.status ? 'Status' : 'Publish'}</Button>
				{/snippet}
			</Popover.Trigger>
			<Popover.Content align="end" sideOffset={8} class="grid w-96 max-w-[calc(100vw-1rem)] gap-4">
				{#if flow.stage === 'setup'}
					<h2 class="text-base font-semibold">When should it go out?</h2>
					<WhenChoice {flow} />
					<AudienceLine {flow} />
					<div class="flex items-center justify-between gap-3">
						<TestSend {flow} />
						<Button onclick={() => flow.review()}>Continue</Button>
					</div>
				{:else if flow.stage === 'confirm'}
					<h2 class="text-base font-semibold">
						{flow.when === 'now' ? 'Publish now?' : `Schedule for ${flow.whenLabel}?`}
					</h2>
					<div><ConfirmText {flow} /></div>
					<div class="grid grid-cols-2 gap-2">
						<Button variant="secondary" onclick={() => flow.back()}>Back</Button>
						<Button onclick={() => flow.publish()}>{action}</Button>
					</div>
				{:else}
					<CampaignStatus {flow} compact />
				{/if}
			</Popover.Content>
		</Popover.Root>
	{/snippet}

	<!-- Once published, one quiet line under the bar keeps the status in view with the panel closed. -->
	{#snippet banner()}
		{#if flow.status}
			<p class="flex items-center justify-center gap-2 pb-2 text-sm" role="status">
				<StatusBadge status={flow.status} class="bg-background" />
				{#if flow.delivered !== null && flow.status !== 'failed'}
					<span class="text-muted-foreground tabular-nums">
						{formatCount(flow.delivered)} of {flow.audienceLabel} delivered
					</span>
				{:else if flow.status === 'scheduled'}
					<span class="text-muted-foreground">Goes out {flow.whenLabel}</span>
				{:else}
					<span class="text-muted-foreground">Nothing was delivered</span>
				{/if}
			</p>
		{/if}
	{/snippet}
</EditorBackdrop>
