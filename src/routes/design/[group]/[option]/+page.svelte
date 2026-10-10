<script lang="ts">
	import { resolve } from '$app/paths';
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import { personaLabels, statusLabels } from '$designs/registry';

	let { data } = $props();
	const Design = $derived(data.component);
</script>

<svelte:head><title>{data.option.title} · {data.group.title}</title></svelte:head>

<Design />

<!-- Viewer chrome: not part of the design. -->
<nav
	aria-label="Design options"
	class="fixed bottom-3 left-1/2 z-50 flex -translate-x-1/2 items-center gap-1 rounded-full border bg-background p-1 shadow-lg"
>
	<Button variant="ghost" size="sm" class="rounded-full" href={resolve('/design')}>
		<ArrowLeftIcon /> Designs
	</Button>
	<Badge variant="outline" class="hidden sm:inline-flex">
		{personaLabels[data.group.persona]} · {statusLabels[data.group.status]}
	</Badge>
	{#each data.group.options as option (option.slug)}
		<Button
			variant={option.slug === data.option.slug ? 'default' : 'ghost'}
			size="sm"
			class="rounded-full"
			href={resolve('/design/[group]/[option]', { group: data.group.slug, option: option.slug })}
		>
			{option.slug === 'chosen'
				? 'Chosen'
				: option.slug.replace('option-', 'Option ')}{option.chosen && option.slug !== 'chosen'
				? ' ✓'
				: ''}
		</Button>
	{/each}
</nav>
