<!-- Autosave indicator. Announced politely so screen readers hear a save without losing focus. -->
<script lang="ts">
	import CheckIcon from '@lucide/svelte/icons/check';
	import CircleAlertIcon from '@lucide/svelte/icons/circle-alert';
	import { Spinner } from '$lib/components/ui/spinner/index.js';
	import type { EditorState } from './editor-state.svelte';

	let { editor }: { editor: EditorState } = $props();
</script>

<span class="inline-flex items-center gap-1.5 text-xs whitespace-nowrap" role="status">
	{#if editor.save === 'saving'}
		<Spinner class="size-3.5" /><span class="text-muted-foreground">Saving…</span>
	{:else if editor.save === 'saved'}
		<CheckIcon class="size-3.5 text-emerald-700 dark:text-emerald-400" />
		<span class="text-muted-foreground">Saved just now</span>
	{:else if editor.save === 'conflict'}
		<CircleAlertIcon class="size-3.5 text-amber-700 dark:text-amber-400" /><span
			>Not saved: edit conflict</span
		>
	{:else}
		<CircleAlertIcon class="size-3.5 text-destructive" /><span>Not saved</span>
	{/if}
</span>
