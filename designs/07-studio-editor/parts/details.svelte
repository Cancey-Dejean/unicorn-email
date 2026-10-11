<script lang="ts">
	import { Input } from '$lib/components/ui/input/index.js';
	import { Label } from '$lib/components/ui/label/index.js';
	import { Switch } from '$lib/components/ui/switch/index.js';
	import { cn } from '$lib/utils.js';
	import type { EditorState } from './editor-state.svelte';

	let { editor, inline = false }: { editor: EditorState; inline?: boolean } = $props();
</script>

<div class={cn('grid gap-4', inline && 'md:grid-cols-[1fr_1fr_1fr_auto] md:items-end')}>
	<div class="grid gap-1.5">
		<Label for="promo-name">Name</Label>
		<Input id="promo-name" bind:value={editor.name} oninput={() => editor.touch()} />
		{#if !inline}<p class="text-xs text-muted-foreground">Only your team sees this.</p>{/if}
	</div>
	<div class="grid gap-1.5">
		<Label for="promo-subject">Subject</Label>
		<Input id="promo-subject" bind:value={editor.subject} oninput={() => editor.touch()} />
		{#if !inline}<p class="text-xs text-muted-foreground">
				The title subscribers see in their inbox.
			</p>{/if}
	</div>
	<div class="grid gap-1.5">
		<Label for="promo-preheader">Preheader</Label>
		<Input
			id="promo-preheader"
			placeholder="One line shown beside the subject"
			bind:value={editor.preheader}
			oninput={() => editor.touch()}
		/>
	</div>
	<div class={cn('flex items-center gap-3', !inline && 'rounded-lg border p-3')}>
		<div class="min-w-0 flex-1">
			<Label for="promo-tailwind">Tailwind CSS</Label>
			{#if !inline}
				<p class="text-xs text-muted-foreground">
					Use Tailwind classes in your HTML. They are compiled to plain CSS when you save.
				</p>
			{/if}
		</div>
		<Switch id="promo-tailwind" bind:checked={editor.tailwind} />
	</div>
</div>
