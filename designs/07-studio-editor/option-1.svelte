<!--
	07 Studio editor · Option 1: Code and preview side by side, checks in a bottom panel

	Mobbin references (researched through the Mobbin MCP):
	- Codecademy — https://mobbin.com/screens/e2b573e0-cea5-439f-9c34-33a811e05340
	  Taken: file tabs above the code on the left, the rendered page on the right, one divider.
	- Customer.io — https://mobbin.com/screens/3dee539c-7dd1-454f-a48a-01b54af3ef03
	  Taken: "Last saved" beside the name, and a Review errors control in the bar that opens the
	  list of problems.
-->
<script lang="ts">
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import ChevronUpIcon from '@lucide/svelte/icons/chevron-up';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Resizable from '$lib/components/ui/resizable/index.js';
	import * as Tabs from '$lib/components/ui/tabs/index.js';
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
	let panel = $state('checks');
	let open = $state(true);
</script>

<div class="flex h-svh flex-col bg-background">
	<EditorHeader {editor} />
	<ConflictBanner {editor} />

	<Resizable.PaneGroup direction="horizontal" class="min-h-0 flex-1">
		<Resizable.Pane defaultSize={45} minSize={25}><CodePanel {editor} /></Resizable.Pane>
		<Resizable.Handle aria-label="Resize panels" withHandle />
		<Resizable.Pane defaultSize={55} minSize={25}><Preview {editor} /></Resizable.Pane>
	</Resizable.PaneGroup>

	<!-- Bottom panel: checks, details and history share one strip that can be collapsed. -->
	<Tabs.Root bind:value={panel} class="shrink-0 gap-0 border-t">
		<div class="flex h-10 items-center gap-2 px-2">
			<Tabs.List class="h-8" aria-label="Panel">
				<Tabs.Trigger value="checks" onclick={() => (open = true)}>
					Checks <ChecksSummary {editor} />
				</Tabs.Trigger>
				<Tabs.Trigger value="details" onclick={() => (open = true)}>Details</Tabs.Trigger>
				<Tabs.Trigger value="history" onclick={() => (open = true)}>History</Tabs.Trigger>
			</Tabs.List>
			<Button
				variant="ghost"
				size="icon-sm"
				class="ml-auto"
				aria-label={open ? 'Collapse panel' : 'Expand panel'}
				aria-expanded={open}
				onclick={() => (open = !open)}
			>
				{#if open}<ChevronDownIcon />{:else}<ChevronUpIcon />{/if}
			</Button>
		</div>
		{#if open}
			<div class="h-52 overflow-y-auto border-t p-4">
				<Tabs.Content value="checks"><Checks {editor} columns /></Tabs.Content>
				<Tabs.Content value="details"><Details {editor} inline /></Tabs.Content>
				<Tabs.Content value="history" class="max-w-2xl"><History {editor} /></Tabs.Content>
			</div>
		{/if}
	</Tabs.Root>
</div>
