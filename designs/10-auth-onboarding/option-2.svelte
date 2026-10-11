<!--
	10 Auth and onboarding · Option 2: Split, with a promotion beside it

	Starts from the shadcn-svelte login-02 block: the form in one half, a picture in the other.
	Here the picture is a real promotion, so the product explains itself. The second half is
	hidden below lg. These screens sit outside the dashboard shell.

	Mobbin references (researched through the Mobbin MCP):
	- Clay — https://mobbin.com/screens/c8a7c270-676e-4cbd-9fb8-3e96a01022f5
	  Taken: name top left, the form in the left half, the product itself shown in the right half.
	- fal — https://mobbin.com/screens/6b2cc39b-b142-4589-b277-1583b445f8f1
	  Taken: after sign-up the same split stays, with the "how will you use it" cards on the left.
	- Wix — https://mobbin.com/screens/36826f7f-bb98-4373-a099-255e01825973
	  Taken: beside the application form, a short numbered "how it works".
-->
<script lang="ts">
	import PromotionFrame from '$lib/components/promotion-frame.svelte';
	import { promotions } from '$designs/mock/data';
	import ApplicationForm from './parts/application-form.svelte';
	import ApplicationSent from './parts/application-sent.svelte';
	import { AuthFlow, reviewSteps } from './parts/auth-flow.svelte';
	import Brand from './parts/brand.svelte';
	import ClerkStandIn from './parts/clerk-stand-in.svelte';
	import PersonaChoice from './parts/persona-choice.svelte';
	import PersonaContinue from './parts/persona-continue.svelte';
	import StagePicker from './parts/stage-picker.svelte';

	const flow = new AuthFlow();
	const promotion = promotions.autumnTable;
	const applying = $derived(flow.stage === 'apply' || flow.stage === 'submitted');
</script>

<div class="grid min-h-svh lg:grid-cols-2">
	<div class="flex flex-col gap-8 p-4 sm:p-8">
		<Brand />
		<main class="flex flex-1 items-center justify-center">
			<div class="grid w-full max-w-md justify-items-center gap-6">
				{#if flow.stage === 'sign-in' || flow.stage === 'sign-up'}
					<ClerkStandIn {flow} />
				{:else if flow.stage === 'persona'}
					<h1 class="justify-self-start text-2xl font-semibold">How will you use Email Mark?</h1>
					<div class="grid w-full gap-6">
						<PersonaChoice {flow} layout="cards" />
						<PersonaContinue {flow} />
					</div>
				{:else if flow.stage === 'apply'}
					<h1 class="justify-self-start text-2xl font-semibold">Apply to publish</h1>
					<div class="w-full"><ApplicationForm {flow} /></div>
				{:else}
					<div class="w-full"><ApplicationSent {flow} /></div>
				{/if}
			</div>
		</main>
	</div>

	<aside class="hidden bg-muted p-8 lg:flex lg:items-center lg:justify-center">
		{#if applying}
			<div class="grid max-w-sm gap-4">
				<h2 class="font-medium">How it works</h2>
				<ol class="grid gap-4 text-sm">
					{#each reviewSteps as step, index (step)}
						<li class="flex gap-3">
							<span class="text-muted-foreground tabular-nums">{index + 1}.</span>{step}
						</li>
					{/each}
				</ol>
			</div>
		{:else}
			<div
				class="h-[min(44rem,80svh)] w-full max-w-md overflow-hidden rounded-2xl border shadow-sm"
			>
				<PromotionFrame
					{promotion}
					title="Sample promotion from {promotion.publisher.name}: {promotion.title}"
				/>
			</div>
		{/if}
	</aside>
</div>

<StagePicker {flow} />
