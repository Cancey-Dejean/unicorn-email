<!-- The two ways to use Email Mark, as a radio group. Rows stack; cards sit side by side. -->
<script lang="ts">
	import InboxIcon from '@lucide/svelte/icons/inbox';
	import SendIcon from '@lucide/svelte/icons/send';
	import { cn } from '$lib/utils.js';
	import { personas, type AuthFlow } from './auth-flow.svelte';

	let { flow, layout = 'rows' }: { flow: AuthFlow; layout?: 'rows' | 'cards' } = $props();
	const icons = { subscriber: InboxIcon, publisher: SendIcon };
</script>

<div
	role="radiogroup"
	aria-label="How you will use Email Mark"
	class={cn('grid gap-3', layout === 'cards' && 'sm:grid-cols-2')}
>
	{#each personas as persona (persona.value)}
		{@const Icon = icons[persona.value]}
		<button
			role="radio"
			aria-checked={flow.persona === persona.value}
			class={cn(
				'flex gap-3 rounded-xl border p-4 text-left outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 aria-checked:border-primary aria-checked:ring-1 aria-checked:ring-primary',
				layout === 'cards' && 'sm:flex-col sm:p-5'
			)}
			onclick={() => flow.choose(persona.value)}
		>
			<Icon class="mt-0.5 size-5 shrink-0" />
			<span class="grid gap-1">
				<span class="font-medium">{persona.title}</span>
				<span class="text-sm text-muted-foreground">{persona.description}</span>
			</span>
		</button>
	{/each}
</div>
