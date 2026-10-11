<!-- HTML and CSS tabs over the code editor, with the reason shown when a draft cannot be saved. -->
<script lang="ts">
	import CodeEditor from '$lib/components/code-editor.svelte';
	import * as Alert from '$lib/components/ui/alert/index.js';
	import * as Tabs from '$lib/components/ui/tabs/index.js';
	import CircleAlertIcon from '@lucide/svelte/icons/circle-alert';
	import type { EditorState } from './editor-state.svelte';

	let { editor }: { editor: EditorState } = $props();
</script>

<div class="flex h-full min-h-0 flex-col">
	<div class="flex h-10 shrink-0 items-center gap-2 border-b px-2">
		<Tabs.Root
			value={editor.file}
			onValueChange={(value) => (editor.file = value as 'html' | 'css')}
		>
			<Tabs.List aria-label="File" class="h-8">
				<Tabs.Trigger value="html">HTML</Tabs.Trigger>
				<Tabs.Trigger value="css">{editor.tailwind ? 'CSS + Tailwind' : 'CSS'}</Tabs.Trigger>
			</Tabs.List>
		</Tabs.Root>
		<span class="ml-auto text-xs text-muted-foreground tabular-nums">
			{(editor.bytes / 1000).toFixed(1)} kB
		</span>
	</div>
	{#if editor.save === 'invalid'}
		<Alert.Root variant="destructive" class="rounded-none border-x-0 border-t-0">
			<CircleAlertIcon />
			<Alert.Title>Not saved: the CSS has an unclosed block</Alert.Title>
			<Alert.Description>
				A “{'{'}” on CSS line 41 is never closed. Your last saved version is safe; fix this and
				saving resumes.
			</Alert.Description>
		</Alert.Root>
	{/if}
	<div class="min-h-0 flex-1">
		{#if editor.file === 'html'}
			<CodeEditor
				bind:value={() => editor.html, (v) => ((editor.html = v), editor.touch())}
				language="html"
				label="Promotion HTML"
			/>
		{:else}
			<CodeEditor
				bind:value={() => editor.css, (v) => ((editor.css = v), editor.touch())}
				language="css"
				label="Promotion CSS"
			/>
		{/if}
	</div>
</div>
