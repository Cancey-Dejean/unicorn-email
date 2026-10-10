<!-- Loading placeholder shaped like the chosen inbox table (02). -->
<script lang="ts">
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';
	import * as Table from '$lib/components/ui/table/index.js';

	let { rows = 8 }: { rows?: number } = $props();
	const widths = ['w-2/3', 'w-1/2', 'w-3/4', 'w-2/5', 'w-3/5'];
</script>

<div aria-busy="true">
	<span class="sr-only" role="status">Loading your inbox…</span>
	<Table.Root aria-hidden="true">
		<Table.Header>
			<Table.Row>
				<Table.Head class="w-10 pl-4"><Skeleton class="size-4" /></Table.Head>
				<Table.Head class="hidden w-56 md:table-cell">Publisher</Table.Head>
				<Table.Head>Promotion</Table.Head>
				<Table.Head class="hidden w-28 pr-4 text-right md:table-cell">Received</Table.Head>
			</Table.Row>
		</Table.Header>
		<Table.Body>
			{#each { length: rows }, index (index)}
				<Table.Row class="hover:bg-transparent">
					<Table.Cell class="pl-4"><Skeleton class="size-4" /></Table.Cell>
					<Table.Cell class="hidden md:table-cell">
						<span class="flex items-center gap-2">
							<Skeleton class="size-6 rounded-full" /><Skeleton class="h-4 w-28" />
						</span>
					</Table.Cell>
					<Table.Cell><Skeleton class="h-4 {widths[index % widths.length]}" /></Table.Cell>
					<Table.Cell class="hidden pr-4 md:table-cell">
						<Skeleton class="ml-auto h-4 w-14" />
					</Table.Cell>
				</Table.Row>
			{/each}
		</Table.Body>
	</Table.Root>
</div>
