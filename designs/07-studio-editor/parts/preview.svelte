<!--
	Live preview. The presets change the width of the frame's container, so the promotion's own
	breakpoints and container queries respond exactly as they will in the inbox.
-->
<script lang="ts">
	import PromotionFrame from '$lib/components/promotion-frame.svelte';
	import { Input } from '$lib/components/ui/input/index.js';
	import * as ToggleGroup from '$lib/components/ui/toggle-group/index.js';
	import { cn } from '$lib/utils.js';
	import { widthPresets, type EditorState, type WidthPreset } from './editor-state.svelte';

	let { editor, class: className }: { editor: EditorState; class?: string } = $props();
</script>

<div class={cn('flex h-full min-h-0 flex-col', className)}>
	<div class="flex h-10 shrink-0 items-center gap-2 border-b px-2">
		<ToggleGroup.Root
			type="single"
			size="sm"
			variant="outline"
			value={editor.preset}
			onValueChange={(value) => value && (editor.preset = value as WidthPreset)}
			aria-label="Preview width"
		>
			{#each widthPresets as preset (preset.value)}
				<ToggleGroup.Item value={preset.value} class="text-xs">{preset.label}</ToggleGroup.Item>
			{/each}
		</ToggleGroup.Root>
		{#if editor.preset === 'custom'}
			<label class="flex items-center gap-1 text-xs text-muted-foreground">
				<span class="sr-only">Custom width in pixels</span>
				<Input
					type="number"
					min={240}
					max={1600}
					class="h-7 w-20"
					bind:value={editor.customWidth}
				/>
				px
			</label>
		{/if}
		<span class="ml-auto text-xs text-muted-foreground tabular-nums">
			{editor.width ? `${editor.width} px wide` : 'Full width'}
		</span>
	</div>
	<div class="flex min-h-0 flex-1 justify-center overflow-x-auto bg-muted p-3">
		<div
			class="h-full max-w-none shrink-0 overflow-hidden rounded-lg border bg-background shadow-xs"
			style="width: {editor.width ? `${editor.width}px` : '100%'}"
		>
			<PromotionFrame promotion={editor.promotion} title="Live preview of {editor.name}" />
		</div>
	</div>
</div>
