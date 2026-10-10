<script lang="ts">
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
</script>

<div class="h-full overflow-hidden" aria-hidden="true">
	<Skeleton class="h-72 w-full rounded-none" />
	<div class="grid gap-4 p-8 sm:grid-cols-3">
		{#each { length: 3 }, index (index)}
			<div class="space-y-3">
				<Skeleton class="aspect-square w-full rounded-xl" />
				<Skeleton class="h-4 w-2/3" /><Skeleton class="h-4 w-1/3" />
			</div>
		{/each}
	</div>
</div>
<span class="sr-only" role="status">Loading promotion…</span>
