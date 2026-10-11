<script lang="ts">
	import { Button } from '$lib/components/ui/button/index.js';
	import { cn } from '$lib/utils.js';
	import { revisions, type EditorState } from './editor-state.svelte';

	let { editor }: { editor: EditorState } = $props();
</script>

<ol class="space-y-1">
	{#each revisions as revision, index (revision.id)}
		<li
			class={cn(
				'flex items-center gap-3 rounded-lg p-2 text-sm',
				revision.id === editor.revisionId && 'bg-accent'
			)}
		>
			<div class="min-w-0 flex-1">
				<p class="truncate font-medium">{revision.note}</p>
				<p class="text-xs text-muted-foreground">{revision.when} · {revision.who}</p>
			</div>
			{#if index === 0}
				<span class="text-xs text-muted-foreground">Current</span>
			{:else}
				<Button variant="ghost" size="sm">Preview</Button>
				<Button variant="outline" size="sm">Restore</Button>
			{/if}
		</li>
	{/each}
</ol>
<p class="mt-3 text-xs text-muted-foreground">
	Restoring makes a new revision, so nothing is ever lost.
</p>
