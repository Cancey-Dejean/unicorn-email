<!--
	10 Auth and onboarding · Option 3: One card on a quiet canvas

	Starts from the shadcn-svelte login-03 block: a muted page, the name above, one card in the
	middle. Onboarding stays in that same card, with a two-step marker. These screens sit outside
	the dashboard shell.

	Mobbin references (researched through the Mobbin MCP):
	- Visual Electric — https://mobbin.com/screens/0dec82db-ab7f-4b50-b93e-ad24079f09ff
	  Taken: a tinted page with the name above a single white card.
	- Descript — https://mobbin.com/screens/e36ff833-6f54-4fe6-8bb7-079993327eae
	  Taken: the "what are you using it for" choices as cards side by side, icon above the title.
	- Grammarly — https://mobbin.com/screens/965e4e5e-731a-4408-9e18-9ff0df5ae986
	  Taken: "Step 1 of 2" with a small bar, so the publisher path is known to be short.
-->
<script lang="ts">
	import * as Card from '$lib/components/ui/card/index.js';
	import ApplicationForm from './parts/application-form.svelte';
	import ApplicationSent from './parts/application-sent.svelte';
	import { AuthFlow } from './parts/auth-flow.svelte';
	import Brand from './parts/brand.svelte';
	import ClerkStandIn from './parts/clerk-stand-in.svelte';
	import PersonaChoice from './parts/persona-choice.svelte';
	import PersonaContinue from './parts/persona-continue.svelte';
	import StagePicker from './parts/stage-picker.svelte';

	const flow = new AuthFlow();
	const auth = $derived(flow.stage === 'sign-in' || flow.stage === 'sign-up');
</script>

<div class="flex min-h-svh flex-col items-center justify-center gap-6 bg-muted p-4 py-10">
	<Brand />
	{#if auth}
		<!-- Clerk brings its own card, so it sits straight on the canvas. -->
		<ClerkStandIn {flow} class="shadow-sm" />
	{:else}
		<Card.Root class="w-full max-w-lg">
			<Card.Header>
				{#if flow.stage !== 'submitted'}
					<div
						class="flex items-center gap-2 pb-2 text-xs text-muted-foreground"
						aria-label="Step {flow.step} of 2"
					>
						<span class="h-1 w-8 rounded-full bg-primary"></span>
						<span class="h-1 w-8 rounded-full {flow.step === 2 ? 'bg-primary' : 'bg-border'}"
						></span>
						Step {flow.step} of 2
					</div>
					<Card.Title class="text-xl">
						{flow.stage === 'persona' ? 'How will you use Email Mark?' : 'Apply to publish'}
					</Card.Title>
					<Card.Description>
						{flow.stage === 'persona'
							? 'Pick one to start with.'
							: 'We review every publisher before they can send.'}
					</Card.Description>
				{/if}
			</Card.Header>
			<Card.Content class="grid gap-6">
				{#if flow.stage === 'persona'}
					<PersonaChoice {flow} layout="cards" />
					<PersonaContinue {flow} />
				{:else if flow.stage === 'apply'}
					<ApplicationForm {flow} />
				{:else}
					<ApplicationSent {flow} />
				{/if}
			</Card.Content>
		</Card.Root>
	{/if}
</div>

<StagePicker {flow} />
