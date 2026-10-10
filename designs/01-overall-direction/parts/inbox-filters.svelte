<script lang="ts">
	import SearchIcon from '@lucide/svelte/icons/search';
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import { Button } from '$lib/components/ui/button/index.js';
	import { Input } from '$lib/components/ui/input/index.js';

	let { showSearch = false }: { showSearch?: boolean } = $props();
</script>

{#if showSearch}
	<div class="relative hidden sm:block">
		<SearchIcon class="absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-muted-foreground" />
		<Input class="h-8 w-44 pl-7" placeholder="Search" aria-label="Search inbox" />
	</div>
{/if}
<Button variant="outline" size="sm">All publishers <ChevronDownIcon /></Button>
<Button variant="outline" size="sm">Unread only</Button>
