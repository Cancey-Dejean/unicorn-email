<!--
	09 Admin · Option 1: Three plain tables

	Built on the shadcn-svelte dashboard-01 block: its shell and table layout. One table per job,
	nothing above it, and each row's one action as a button at the end.

	Mobbin references (researched through the Mobbin MCP):
	- Clerk — https://mobbin.com/screens/2e057059-0646-43b4-996c-75766cc0fd85
	  Taken: a bare table of avatar-and-name rows with the control for each row at its end.
	- Docusign — https://mobbin.com/screens/37a797e3-7d53-4362-9be0-5bc44b245773
	  Taken: a status badge column and one action button per row.
	- PlanetScale — https://mobbin.com/screens/8af442b9-2a21-43a6-a2b5-5b2ff3fbc79d
	  Taken: the audit log as a read-only table of who, a plain sentence, and when.
	- Lindy — https://mobbin.com/screens/44734cf5-29c5-4667-b1da-a3a3b70bef93
	  Taken: a destructive dialog that says what happens and asks for a reason from a list.
-->
<script lang="ts">
	import * as Table from '$lib/components/ui/table/index.js';
	import PublisherAvatar from '$designs/04-search-subscriptions/parts/publisher-avatar.svelte';
	import { formatCount } from '$designs/mock/studio';
	import AdminBadge from './parts/admin-badge.svelte';
	import AdminShell from './parts/admin-shell.svelte';
	import { AdminState, sentence } from './parts/admin-state.svelte';
	import AdminTabs, { type AdminSurface } from './parts/admin-tabs.svelte';
	import ReasonDialog from './parts/reason-dialog.svelte';
	import SubjectAction from './parts/subject-action.svelte';
	import SubjectSheet from './parts/subject-sheet.svelte';

	const admin = new AdminState();
	let surface = $state<AdminSurface>('Publishers');

	const rowButton =
		'rounded-sm text-left font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50';
</script>

<AdminShell title={surface}>
	{#snippet actions()}<AdminTabs bind:value={surface} />{/snippet}

	{#if surface === 'Publishers'}
		<Table.Root>
			<Table.Header>
				<Table.Row>
					<Table.Head class="pl-4 lg:pl-6">Publisher</Table.Head>
					<Table.Head>Status</Table.Head>
					<Table.Head class="max-lg:hidden">Since</Table.Head>
					<Table.Head class="text-right max-md:hidden">Followers</Table.Head>
					<Table.Head class="pr-4 lg:pr-6"><span class="sr-only">Action</span></Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#each admin.publishers as publisher (publisher.publisher.slug)}
					<Table.Row>
						<Table.Cell class="w-full max-w-0 pl-4 lg:pl-6">
							<span class="flex items-center gap-3">
								<PublisherAvatar publisher={publisher.publisher} />
								<button
									class="{rowButton} min-w-0 truncate"
									onclick={() => (admin.viewing = { kind: 'publisher', publisher })}
								>
									{publisher.publisher.name}
								</button>
							</span>
						</Table.Cell>
						<Table.Cell><AdminBadge status={publisher.status} /></Table.Cell>
						<Table.Cell class="text-muted-foreground first-letter:uppercase max-lg:hidden">
							{publisher.since}
						</Table.Cell>
						<Table.Cell class="text-right tabular-nums max-md:hidden">
							{formatCount(publisher.publisher.followers)}
						</Table.Cell>
						<Table.Cell class="pr-4 text-right lg:pr-6">
							<SubjectAction state={admin} subject={{ kind: 'publisher', publisher }} />
						</Table.Cell>
					</Table.Row>
				{/each}
			</Table.Body>
		</Table.Root>
	{:else if surface === 'Promotions'}
		<Table.Root>
			<Table.Header>
				<Table.Row>
					<Table.Head class="pl-4 lg:pl-6">Promotion</Table.Head>
					<Table.Head>Status</Table.Head>
					<Table.Head class="max-lg:hidden">Published</Table.Head>
					<Table.Head class="text-right max-md:hidden">Reports</Table.Head>
					<Table.Head class="pr-4 lg:pr-6"><span class="sr-only">Action</span></Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#each admin.promotions as promotion (promotion.id)}
					<Table.Row>
						<Table.Cell class="max-w-0 pl-4 lg:pl-6">
							<button
								class="{rowButton} block max-w-full truncate"
								onclick={() => (admin.viewing = { kind: 'promotion', promotion })}
							>
								{promotion.promotion.title}
							</button>
							<span class="block truncate text-xs text-muted-foreground">
								{promotion.promotion.publisher.name}
							</span>
						</Table.Cell>
						<Table.Cell><AdminBadge status={promotion.status} /></Table.Cell>
						<Table.Cell class="text-muted-foreground max-lg:hidden">
							{promotion.published}
						</Table.Cell>
						<Table.Cell class="text-right tabular-nums max-md:hidden">
							{promotion.reports || '—'}
						</Table.Cell>
						<Table.Cell class="pr-4 text-right lg:pr-6">
							<SubjectAction state={admin} subject={{ kind: 'promotion', promotion }} />
						</Table.Cell>
					</Table.Row>
				{/each}
			</Table.Body>
		</Table.Root>
	{:else}
		<Table.Root>
			<Table.Header>
				<Table.Row>
					<Table.Head class="pl-4 lg:pl-6">Who</Table.Head>
					<Table.Head class="w-2/5">What</Table.Head>
					<Table.Head class="w-1/3 max-md:hidden">Reason</Table.Head>
					<Table.Head class="pr-4 text-right lg:pr-6">When</Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#each admin.events as event (event.id)}
					<Table.Row>
						<Table.Cell class="pl-4 font-medium lg:pl-6">{event.actor}</Table.Cell>
						<Table.Cell class="max-w-0 truncate first-letter:uppercase">
							{sentence(event)}
						</Table.Cell>
						<Table.Cell class="max-w-0 truncate text-muted-foreground max-md:hidden">
							{event.reason ?? '—'}{event.note ? ` · ${event.note}` : ''}
						</Table.Cell>
						<Table.Cell class="pr-4 text-right text-muted-foreground tabular-nums lg:pr-6">
							{event.day}, {event.time}
						</Table.Cell>
					</Table.Row>
				{/each}
			</Table.Body>
		</Table.Root>
	{/if}
</AdminShell>

<SubjectSheet state={admin} />
<ReasonDialog state={admin} />
