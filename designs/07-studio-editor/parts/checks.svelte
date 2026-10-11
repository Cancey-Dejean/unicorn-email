<!-- Prepublish checks: blocking problems first, then warnings, then what passed. -->
<script lang="ts" module>
	import type { Component } from 'svelte';
	import CircleCheckIcon from '@lucide/svelte/icons/circle-check';
	import OctagonXIcon from '@lucide/svelte/icons/octagon-x';
	import TriangleAlertIcon from '@lucide/svelte/icons/triangle-alert';
	import type { Check } from './editor-state.svelte';

	export const levelInfo: Record<
		Check['level'],
		{ label: string; icon: Component; class: string }
	> = {
		blocking: { label: 'Must fix', icon: OctagonXIcon, class: 'text-destructive' },
		warning: {
			label: 'Worth fixing',
			icon: TriangleAlertIcon,
			class: 'text-amber-700 dark:text-amber-400'
		},
		pass: {
			label: 'Passed',
			icon: CircleCheckIcon,
			class: 'text-emerald-700 dark:text-emerald-400'
		}
	};
	const order: Check['level'][] = ['blocking', 'warning', 'pass'];
</script>

<script lang="ts">
	import { Button } from '$lib/components/ui/button/index.js';
	import type { EditorState } from './editor-state.svelte';

	let { editor, columns = false }: { editor: EditorState; columns?: boolean } = $props();
</script>

<div class={columns ? 'grid gap-x-6 gap-y-4 md:grid-cols-3' : 'space-y-4'}>
	{#each order as level (level)}
		{@const info = levelInfo[level]}
		{@const items = editor.checks.filter((c) => c.level === level)}
		<section>
			<h3 class="flex items-center gap-1.5 text-sm font-medium {info.class}">
				<info.icon class="size-4" />{info.label}
				<span class="text-muted-foreground">{items.length}</span>
			</h3>
			<ul class="mt-1.5 space-y-2">
				{#each items as check (check.id)}
					<li class="text-sm">
						<p class="font-medium">{check.title}</p>
						<p class="text-muted-foreground">{check.detail}</p>
						{#if check.where}
							<Button variant="link" size="sm" class="h-auto p-0 text-xs"
								>Go to {check.where}</Button
							>
						{/if}
					</li>
				{:else}
					<li class="text-sm text-muted-foreground">None.</li>
				{/each}
			</ul>
		</section>
	{/each}
</div>
