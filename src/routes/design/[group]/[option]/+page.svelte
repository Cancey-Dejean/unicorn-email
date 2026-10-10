<script lang="ts">
	import { resolve } from '$app/paths';
	import CheckIcon from '@lucide/svelte/icons/check';
	import LayersIcon from '@lucide/svelte/icons/layers';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu/index.js';
	import { personaLabels, statusLabels } from '$designs/registry';

	let { data } = $props();
	const Design = $derived(data.component);

	const label = (slug: string) =>
		slug === 'chosen' ? 'Chosen mix' : slug.replace('option-', 'Option ');
</script>

<svelte:head><title>{data.option.title} · {data.group.title}</title></svelte:head>

<Design />

<!-- Viewer chrome: not part of the design. A small tab on the left edge, clear of the designs' own controls. -->
<DropdownMenu.Root>
	<DropdownMenu.Trigger>
		{#snippet child({ props })}
			<Button
				{...props}
				variant="outline"
				size="icon-sm"
				class="fixed top-1/2 left-0 z-50 -translate-y-1/2 rounded-l-none border-l-0 shadow-lg"
				aria-label="Design options: {label(data.option.slug)}"
				title="Design options"
			>
				<LayersIcon />
			</Button>
		{/snippet}
	</DropdownMenu.Trigger>
	<DropdownMenu.Content align="center" side="right" class="w-72">
		<DropdownMenu.Label>
			{data.group.title}
			<span class="block text-xs font-normal text-muted-foreground">
				{personaLabels[data.group.persona]} · {statusLabels[data.group.status]}
			</span>
		</DropdownMenu.Label>
		<DropdownMenu.Separator />
		{#each data.group.options as option (option.slug)}
			<DropdownMenu.Item>
				{#snippet child({ props })}
					<a
						{...props}
						href={resolve('/design/[group]/[option]', {
							group: data.group.slug,
							option: option.slug
						})}
						aria-current={option.slug === data.option.slug ? 'page' : undefined}
					>
						<span class="min-w-0 flex-1">
							<span class="block text-xs text-muted-foreground">
								{label(option.slug)}{option.chosen ? ' · Chosen' : ''}
							</span>
							<span class="block truncate">{option.title}</span>
						</span>
						{#if option.slug === data.option.slug}<CheckIcon />{/if}
					</a>
				{/snippet}
			</DropdownMenu.Item>
		{/each}
		<DropdownMenu.Separator />
		<DropdownMenu.Item>
			{#snippet child({ props })}
				<a {...props} href={resolve('/design')}>All designs</a>
			{/snippet}
		</DropdownMenu.Item>
	</DropdownMenu.Content>
</DropdownMenu.Root>
