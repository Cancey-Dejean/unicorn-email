<!--
	07 Studio editor · Option 2: Code, preview and an inspector

	Mobbin references (researched through the Mobbin MCP):
	- AutoSend — https://mobbin.com/screens/d2d09f6f-8c93-4ee3-a969-a77f8733ec50
	  Taken: a properties column down the right edge beside the content, device toggle above it.
	- Base44 — https://mobbin.com/screens/d632edff-b5fd-4be3-ab76-0d5f61721f5b
	  Taken: code and preview as two titled panes, each with its own small toolbar.
-->
<script lang="ts">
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
</script>

<div class="flex h-svh flex-col bg-background">
	<EditorHeader {editor} />
	<ConflictBanner {editor} />

	<div class="flex min-h-0 flex-1">
		<Resizable.PaneGroup direction="horizontal" class="min-w-0 flex-1">
			<Resizable.Pane defaultSize={45} minSize={25}><CodePanel {editor} /></Resizable.Pane>
			<Resizable.Handle aria-label="Resize panels" withHandle />
			<Resizable.Pane defaultSize={55} minSize={25}><Preview {editor} /></Resizable.Pane>
		</Resizable.PaneGroup>

		<!-- Inspector: always visible, so checks update beside the code as you type. -->
		<aside class="hidden w-80 shrink-0 flex-col border-l lg:flex" aria-label="Inspector">
			<Tabs.Root value="checks" class="min-h-0 flex-1 gap-0">
				<div class="flex h-10 shrink-0 items-center border-b px-2">
					<Tabs.List class="h-8 w-full" aria-label="Inspector">
						<Tabs.Trigger value="checks">Checks <ChecksSummary {editor} /></Tabs.Trigger>
						<Tabs.Trigger value="details">Details</Tabs.Trigger>
						<Tabs.Trigger value="history">History</Tabs.Trigger>
					</Tabs.List>
				</div>
				<div class="min-h-0 flex-1 overflow-y-auto p-4">
					<Tabs.Content value="checks"><Checks {editor} /></Tabs.Content>
					<Tabs.Content value="details"><Details {editor} /></Tabs.Content>
					<Tabs.Content value="history"><History {editor} /></Tabs.Content>
				</div>
			</Tabs.Root>
		</aside>
	</div>
</div>
