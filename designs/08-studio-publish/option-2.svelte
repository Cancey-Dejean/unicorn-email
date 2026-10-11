<!--
	08 Studio publish · Option 2: One short page

	Mobbin references (researched through the Mobbin MCP):
	- Mailchimp — https://mobbin.com/screens/21b6b0ef-7496-4013-ab72-6d7bfea352b5
	  Taken: a single column of plainly-titled sections (who, when) with the content preview
	  beside it, and one send button.
	- Customer.io — https://mobbin.com/screens/1bf2ba3d-44c9-4580-b59e-ced6656114ba
	  Taken: the review reads top to bottom like a summary, one fact per section.
	- Podia — https://mobbin.com/screens/6549a154-7e9b-415f-a86f-caedaa9cb0b2
	  Taken: after sending, the page becomes one status card with the count sent.
-->
<script lang="ts">
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import PromotionFrame from '$lib/components/promotion-frame.svelte';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Dialog from '$lib/components/ui/dialog/index.js';
	import AudienceLine from './parts/audience-line.svelte';
	import CampaignStatus from './parts/campaign-status.svelte';
	import ConfirmText from './parts/confirm-text.svelte';
	import { PublishFlow } from './parts/publish-flow.svelte';
	import StagePicker from './parts/stage-picker.svelte';
	import TestSend from './parts/test-send.svelte';
	import WhenChoice from './parts/when-choice.svelte';

	const flow = new PublishFlow();
	const action = $derived(flow.when === 'now' ? 'Publish now' : 'Schedule');
</script>

<div class="flex min-h-svh flex-col bg-background">
	<header class="flex h-14 shrink-0 items-center gap-2 px-3">
		<Button variant="ghost" size="sm"><ChevronLeftIcon /> Back to editing</Button>
		<span class="ml-auto max-md:hidden"><StagePicker {flow} /></span>
	</header>

	<main class="mx-auto grid w-full max-w-4xl flex-1 gap-10 px-4 py-8 md:grid-cols-[1fr_18rem]">
		<div class="max-w-md">
			{#if flow.status}
				<p class="text-sm text-muted-foreground">{flow.title}</p>
				<div class="mt-2"><CampaignStatus {flow} /></div>
			{:else}
				<h1 class="text-2xl font-semibold tracking-tight">Publish</h1>
				<p class="mt-1 text-muted-foreground">{flow.title}</p>

				<section class="mt-8">
					<h2 class="mb-3 font-medium">Who gets it</h2>
					<AudienceLine {flow} />
				</section>
				<section class="mt-8">
					<h2 class="mb-3 font-medium">When</h2>
					<WhenChoice {flow} />
				</section>
				<div class="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
					<Button onclick={() => flow.review()}>{action}</Button>
					<TestSend {flow} />
				</div>
			{/if}
		</div>

		<!-- What is being published, kept small and to the side. -->
		<aside class="max-md:hidden">
			<div class="aspect-3/4 overflow-hidden rounded-xl border shadow-xs">
				<div class="pointer-events-none size-[250%] origin-top-left scale-40">
					<PromotionFrame
						promotion={flow.promotion}
						title="Preview of {flow.title}"
						tabindex={-1}
						aria-hidden="true"
					/>
				</div>
			</div>
		</aside>
	</main>
</div>

<Dialog.Root
	bind:open={
		() => flow.stage === 'confirm', (open) => !open && flow.stage === 'confirm' && flow.back()
	}
>
	<Dialog.Content class="sm:max-w-md">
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
	</Dialog.Content>
</Dialog.Root>
