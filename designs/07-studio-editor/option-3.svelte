<!--
	07 Studio editor · Option 3: One thing at a time, checks at the publish button

	Mobbin references (researched through the Mobbin MCP):
	- Bolt.new — https://mobbin.com/screens/c69383d1-1eab-438b-b9aa-a36dff219c28
	  Taken: a Code / Preview switch at the top of the work area instead of permanent panes.
	- Klaviyo — https://mobbin.com/screens/f7e23172-ac84-4f27-9370-c0631b683457
	  Taken: the device toggle centred above a preview that sits on a dark canvas.
	- Lovable — https://mobbin.com/screens/ffab5d4d-65c1-420f-befc-05fd2e9bb2de
	  Taken: pressing Publish opens a small panel with the scan result and its warning count
	  before anything is published.
-->
<script lang="ts">
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import HistoryIcon from '@lucide/svelte/icons/history';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Popover from '$lib/components/ui/popover/index.js';
	import * as Resizable from '$lib/components/ui/resizable/index.js';
	import * as Sheet from '$lib/components/ui/sheet/index.js';
	import * as ToggleGroup from '$lib/components/ui/toggle-group/index.js';
	import Checks from './parts/checks.svelte';
	import ChecksSummary from './parts/checks-summary.svelte';
	import CodePanel from './parts/code-panel.svelte';
	import ConflictBanner from './parts/conflict-banner.svelte';
	import Details from './parts/details.svelte';
	import EditorHeader from './parts/editor-header.svelte';
	import { EditorState } from './parts/editor-state.svelte';
	import History from './parts/history.svelte';
	import Preview from './parts/preview.svelte';

	const editor = new EditorState();
	let mode = $state<'code' | 'split' | 'preview'>('split');
	let checksOpen = $state(true);
</script>

<div class="flex h-svh flex-col bg-background">
	<EditorHeader {editor}>
		{#snippet middle()}
			<ToggleGroup.Root
				type="single"
				size="sm"
				variant="outline"
				value={mode}
				onValueChange={(value) => value && (mode = value as typeof mode)}
				aria-label="View"
				class="mx-auto max-md:hidden"
			>
				<ToggleGroup.Item value="code">Code</ToggleGroup.Item>
				<ToggleGroup.Item value="split">Split</ToggleGroup.Item>
				<ToggleGroup.Item value="preview">Preview</ToggleGroup.Item>
			</ToggleGroup.Root>
		{/snippet}
		{#snippet publish()}
			<Sheet.Root>
				<Sheet.Trigger>
					{#snippet child({ props })}
						<Button {...props} variant="ghost" size="icon-sm" aria-label="Revision history">
							<HistoryIcon />
						</Button>
					{/snippet}
				</Sheet.Trigger>
				<Sheet.Content side="right">
					<Sheet.Header>
						<Sheet.Title>Revision history</Sheet.Title>
						<Sheet.Description>Every save is kept. Restore any of them.</Sheet.Description>
					</Sheet.Header>
					<div class="px-4"><History {editor} /></div>
				</Sheet.Content>
			</Sheet.Root>
			<!-- Checks live at the point of publishing rather than in a permanent panel. -->
			<Popover.Root bind:open={checksOpen}>
				<Popover.Trigger>
					{#snippet child({ props })}
						<Button {...props} size="sm">
							Publish <ChecksSummary {editor} />
						</Button>
					{/snippet}
				</Popover.Trigger>
				<Popover.Content align="end" class="max-h-[70svh] w-96 overflow-y-auto">
					<h2 class="font-medium">Before you publish</h2>
					<p class="mb-4 text-sm text-muted-foreground">
						{editor.count.blocking
							? `Fix ${editor.count.blocking} ${editor.count.blocking === 1 ? 'problem' : 'problems'} to continue.`
							: 'Nothing is stopping you.'}
					</p>
					<Checks {editor} />
					<Button class="mt-4 w-full" disabled={!editor.canPublish}>
						Continue to publish <ArrowRightIcon />
					</Button>
				</Popover.Content>
			</Popover.Root>
		{/snippet}
	</EditorHeader>
	<ConflictBanner {editor} />

	<!-- Subject and preheader stay in view above the work area, like the top of a message. -->
	<div class="shrink-0 border-b px-4 py-3"><Details {editor} inline /></div>

	{#if mode === 'split'}
		<Resizable.PaneGroup direction="horizontal" class="min-h-0 flex-1">
			<Resizable.Pane defaultSize={45} minSize={25}><CodePanel {editor} /></Resizable.Pane>
			<Resizable.Handle aria-label="Resize panels" withHandle />
			<Resizable.Pane defaultSize={55} minSize={25}><Preview {editor} /></Resizable.Pane>
		</Resizable.PaneGroup>
	{:else if mode === 'code'}
		<div class="min-h-0 flex-1"><CodePanel {editor} /></div>
	{:else}
		<div class="min-h-0 flex-1"><Preview {editor} /></div>
	{/if}
</div>
