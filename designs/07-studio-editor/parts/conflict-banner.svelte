<!-- Shown when someone else saved the same draft first. Nothing is overwritten silently. -->
<script lang="ts">
	import UsersIcon from '@lucide/svelte/icons/users';
	import * as Alert from '$lib/components/ui/alert/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import type { EditorState } from './editor-state.svelte';

	let { editor }: { editor: EditorState } = $props();
</script>

{#if editor.save === 'conflict'}
	<Alert.Root class="rounded-none border-x-0 border-t-0 bg-amber-50 dark:bg-amber-950/40">
		<UsersIcon />
		<Alert.Title>Priya N. saved a newer version 2 minutes ago</Alert.Title>
		<Alert.Description>
			Your changes are kept here but have not been saved. Choose which version to continue from.
		</Alert.Description>
		<Alert.Action class="flex gap-2">
			<Button variant="ghost" size="sm">Compare</Button>
			<Button variant="outline" size="sm" onclick={() => (editor.save = 'saved')}
				>Load theirs</Button
			>
			<Button size="sm" onclick={() => (editor.save = 'saved')}>Keep mine</Button>
		</Alert.Action>
	</Alert.Root>
{/if}
