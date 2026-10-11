<!-- Continue for the persona choice. A subscriber is done here; a publisher goes on to apply. -->
<script lang="ts">
	import { Button } from '$lib/components/ui/button/index.js';
	import { cn } from '$lib/utils.js';
	import type { AuthFlow } from './auth-flow.svelte';

	let { flow, class: className }: { flow: AuthFlow; class?: string } = $props();
</script>

<div class={cn('grid gap-2', className)}>
	<Button disabled={!flow.persona} onclick={() => flow.continue()}>
		{flow.persona === 'subscriber' ? 'Go to my inbox' : 'Continue'}
	</Button>
	<p class="text-center text-xs text-muted-foreground">
		Publishers get an inbox too, and you can apply to publish later.
	</p>
</div>
