<!-- After applying: what happens next, and something to do in the meantime. -->
<script lang="ts">
	import CircleCheckIcon from '@lucide/svelte/icons/circle-check';
	import { Button } from '$lib/components/ui/button/index.js';
	import type { AuthFlow } from './auth-flow.svelte';

	let { flow }: { flow: AuthFlow } = $props();
</script>

<div class="grid gap-4" role="status">
	<CircleCheckIcon class="size-8 text-emerald-700 dark:text-emerald-400" />
	<div class="grid gap-1">
		<h1 class="text-xl font-semibold">Application sent</h1>
		<p class="text-muted-foreground">
			We review {flow.name.trim() || 'your application'} within two working days and tell you here and
			by email. Until then your inbox is ready to use.
		</p>
	</div>
	<Button class="justify-self-start">Go to my inbox</Button>
</div>
