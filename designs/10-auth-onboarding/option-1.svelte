<!--
	10 Auth and onboarding · Option 1: Centred and bare

	Starts from the shadcn-svelte login-01 block: one narrow centred column on a plain page. These
	screens sit outside the dashboard shell; nobody is signed in yet.

	Mobbin references (researched through the Mobbin MCP):
	- ElevenLabs — https://mobbin.com/screens/454f212d-aaac-4307-b45e-df8ca4eb6248
	  Taken: the name at the top of an empty page and the form alone in the middle.
	- Perplexity — https://mobbin.com/screens/be77de08-7011-42a4-914f-00a1368ec9c5
	  Taken: the "how do you want to use it" question as stacked rows, icon then title and a line.
	- Cake Equity — https://mobbin.com/screens/e204e355-3374-4e66-92dc-cb3fc99af132
	  Taken: a short single-column form under a plain centred heading.
-->
<script lang="ts">
	import ApplicationForm from './parts/application-form.svelte';
	import ApplicationSent from './parts/application-sent.svelte';
	import { AuthFlow } from './parts/auth-flow.svelte';
	import Brand from './parts/brand.svelte';
	import ClerkStandIn from './parts/clerk-stand-in.svelte';
	import PersonaChoice from './parts/persona-choice.svelte';
	import PersonaContinue from './parts/persona-continue.svelte';
	import StagePicker from './parts/stage-picker.svelte';

	const flow = new AuthFlow();
</script>

<div class="flex min-h-svh flex-col items-center gap-10 p-4 pt-8 sm:gap-16 sm:pt-12">
	<Brand />
	<main class="grid w-full max-w-md justify-items-center gap-6">
		{#if flow.stage === 'sign-in' || flow.stage === 'sign-up'}
			<ClerkStandIn {flow} />
		{:else if flow.stage === 'persona'}
			<h1 class="text-center text-2xl font-semibold">How will you use Email Mark?</h1>
			<div class="grid w-full gap-6">
				<PersonaChoice {flow} />
				<PersonaContinue {flow} />
			</div>
		{:else if flow.stage === 'apply'}
			<div class="grid gap-1 text-center">
				<h1 class="text-2xl font-semibold">Apply to publish</h1>
				<p class="text-muted-foreground">We review every publisher before they can send.</p>
			</div>
			<div class="w-full"><ApplicationForm {flow} /></div>
		{:else}
			<div class="w-full"><ApplicationSent {flow} /></div>
		{/if}
	</main>
</div>

<StagePicker {flow} />
