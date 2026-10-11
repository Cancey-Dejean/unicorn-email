<!-- The three counts, as an icon and a number each. -->
<script lang="ts">
	import { levelInfo } from './checks.svelte';
	import type { EditorState } from './editor-state.svelte';

	let { editor }: { editor: EditorState } = $props();
</script>

<span class="inline-flex items-center gap-2 text-xs tabular-nums">
	{#each ['blocking', 'warning', 'pass'] as const as level (level)}
		{@const info = levelInfo[level]}
		<span class="inline-flex items-center gap-0.5 {info.class}">
			<info.icon class="size-3.5" />{editor.count[level]}
			<span class="sr-only">{info.label}</span>
		</span>
	{/each}
</span>
