<!-- The editor's top bar, shared by every option: way back, name, save state and the next step. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Select from '$lib/components/ui/select/index.js';
	import { Separator } from '$lib/components/ui/separator/index.js';
	import { saveStates, type EditorState, type SaveState } from './editor-state.svelte';
	import SaveStatus from './save-status.svelte';

	let { editor, middle, publish }: { editor: EditorState; middle?: Snippet; publish?: Snippet } =
		$props();
</script>

<header class="flex h-12 shrink-0 items-center gap-2 border-b px-2 sm:px-3">
	<Button variant="ghost" size="sm">
		<ArrowLeftIcon /><span class="sr-only md:not-sr-only">Promotions</span>
	</Button>
	<Separator orientation="vertical" class="data-vertical:h-5" />
	<div class="min-w-0">
		<h1 class="truncate text-sm font-medium">{editor.name}</h1>
		<p class="truncate text-xs text-muted-foreground">{editor.publisher.name} · Draft</p>
	</div>
	<SaveStatus {editor} />
	{@render middle?.()}

	<div class="ml-auto flex items-center gap-2">
		<!-- Design-review control: forces each save state so it can be seen. Not part of the app. -->
		<Select.Root
			type="single"
			value={editor.save}
			onValueChange={(value) => (editor.save = value as SaveState)}
		>
			<Select.Trigger
				size="sm"
				class="w-36 border-dashed max-lg:hidden"
				aria-label="Save state to preview"
			>
				State: {saveStates.find((s) => s.value === editor.save)?.label}
			</Select.Trigger>
			<Select.Content>
				{#each saveStates as state (state.value)}
					<Select.Item value={state.value}>{state.label}</Select.Item>
				{/each}
			</Select.Content>
		</Select.Root>
		{#if publish}
			{@render publish()}
		{:else}
			<Button size="sm" disabled={!editor.canPublish}>
				Continue to publish <ArrowRightIcon />
			</Button>
		{/if}
	</div>
</header>
