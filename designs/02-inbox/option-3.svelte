<!--
	02 Inbox · Option 3: Full-width table with bulk actions, message in a side sheet

	Mobbin references (researched through the Mobbin MCP):
	- Pipedrive — https://mobbin.com/screens/ef1079dc-0645-4bab-a9f4-eb26868e75b5
	  Taken: full-width mail table with a checkbox per row and a toolbar of bulk actions that
	  appears with a selected count.
	- Skiff — https://mobbin.com/screens/1c56a7f4-a30a-4398-9376-73f9b76cff43
	  Taken: avatar and verified mark beside the sender, unread dot before the subject, icon-only
	  bulk actions.
-->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import SearchIcon from '@lucide/svelte/icons/search';
	import StarIcon from '@lucide/svelte/icons/star';
	import ArchiveIcon from '@lucide/svelte/icons/archive';
	import MailOpenIcon from '@lucide/svelte/icons/mail-open';
	import EyeOffIcon from '@lucide/svelte/icons/eye-off';
	import BadgeCheckIcon from '@lucide/svelte/icons/badge-check';
	import * as Avatar from '$lib/components/ui/avatar/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import { Checkbox } from '$lib/components/ui/checkbox/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import { ScrollArea } from '$lib/components/ui/scroll-area/index.js';
	import * as Sheet from '$lib/components/ui/sheet/index.js';
	import * as Table from '$lib/components/ui/table/index.js';
	import * as Tabs from '$lib/components/ui/tabs/index.js';
	import { IsMobile } from '$lib/hooks/is-mobile.svelte.js';
	import { cn } from '$lib/utils.js';
	import { readerHref } from '$designs/03-reader/parts/links';
	import { InboxState, folders, type Folder } from './parts/inbox-state.svelte';
	import InboxShell from './parts/inbox-shell.svelte';
	import Reader from './parts/reader.svelte';

	const inbox = new InboxState({ open: false, folder: page.url.searchParams.get('folder') });
	const isMobile = new IsMobile();

	// On phones a side sheet would cover the whole screen anyway, so a tap goes straight to the
	// full-screen reader. Wider screens open the sheet, with Expand leading to the same reader.
	function openDelivery(id: number) {
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved path plus a query string
		if (isMobile.current) goto(readerHref(id, inbox.folder));
		else inbox.open(id);
	}
	// Start with two rows ticked so the bulk toolbar is visible.
	inbox.checked = [2, 4];

	const allChecked = $derived(
		inbox.visible.length > 0 && inbox.visible.every((d) => inbox.checked.includes(d.id))
	);

	function bulk(change: Parameters<InboxState['update']>[1]) {
		inbox.update(inbox.checked, change);
		inbox.checked = [];
	}
</script>

<InboxShell>
	{#snippet actions()}
		<div class="relative hidden sm:block">
			<SearchIcon class="absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-muted-foreground" />
			<Input class="h-8 w-56 pl-7" placeholder="Search" aria-label="Search inbox" />
		</div>
	{/snippet}

	<div class="flex h-12 shrink-0 items-center gap-2 border-b px-4">
		{#if inbox.checked.length}
			<span class="text-sm font-medium whitespace-nowrap">{inbox.checked.length} selected</span>
			<Button variant="outline" size="sm" onclick={() => bulk({ unread: false })}>
				<MailOpenIcon /><span class="sr-only sm:not-sr-only">Mark read</span>
			</Button>
			<Button variant="outline" size="sm" onclick={() => bulk({ favorite: true })}>
				<StarIcon /><span class="sr-only sm:not-sr-only">Favorite</span>
			</Button>
			<Button variant="outline" size="sm" onclick={() => bulk({ archived: true })}>
				<ArchiveIcon /><span class="sr-only sm:not-sr-only">Archive</span>
			</Button>
			<Button variant="outline" size="sm"
				><EyeOffIcon /><span class="sr-only sm:not-sr-only">Hide</span></Button
			>
			<Button variant="ghost" size="sm" class="ml-auto" onclick={() => (inbox.checked = [])}>
				Clear
			</Button>
		{:else}
			<Tabs.Root value={inbox.folder} onValueChange={(value) => (inbox.folder = value as Folder)}>
				<Tabs.List aria-label="Folders">
					{#each folders as folder (folder.value)}
						<Tabs.Trigger value={folder.value}>
							{folder.label} <span class="text-muted-foreground">{inbox.count(folder.value)}</span>
						</Tabs.Trigger>
					{/each}
				</Tabs.List>
			</Tabs.Root>
		{/if}
	</div>

	<ScrollArea class="min-h-0 flex-1">
		<Table.Root>
			<Table.Header>
				<Table.Row>
					<Table.Head class="w-10 pl-4">
						<Checkbox
							checked={allChecked}
							onCheckedChange={(checked) =>
								(inbox.checked = checked ? inbox.visible.map((d) => d.id) : [])}
							aria-label="Select all"
						/>
					</Table.Head>
					<Table.Head class="hidden w-56 md:table-cell">Publisher</Table.Head>
					<Table.Head>Promotion</Table.Head>
					<Table.Head class="w-10"><span class="sr-only">Favorite</span></Table.Head>
					<Table.Head class="hidden w-28 pr-4 text-right md:table-cell">Received</Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#each inbox.visible as delivery (delivery.id)}
					<Table.Row
						data-state={inbox.checked.includes(delivery.id) ? 'selected' : undefined}
						class="cursor-pointer"
						onclick={() => openDelivery(delivery.id)}
					>
						<Table.Cell class="pl-4" onclick={(event) => event.stopPropagation()}>
							<Checkbox
								checked={inbox.checked.includes(delivery.id)}
								onCheckedChange={() => inbox.toggleChecked(delivery.id)}
								aria-label="Select {delivery.title}"
							/>
						</Table.Cell>
						<Table.Cell class="hidden md:table-cell">
							<span class="flex items-center gap-2">
								<Avatar.Root class="size-6">
									<Avatar.Fallback class="{delivery.art} text-[10px] font-semibold text-stone-900">
										{delivery.initials}
									</Avatar.Fallback>
								</Avatar.Root>
								<span class={cn('truncate', delivery.unread && 'font-semibold')}>
									{delivery.publisher}
								</span>
								{#if delivery.promotion.publisher.verified}
									<BadgeCheckIcon
										class="size-3.5 shrink-0 text-emerald-700 dark:text-emerald-400"
										aria-label="Verified"
									/>
								{/if}
							</span>
						</Table.Cell>
						<Table.Cell class="max-w-0">
							<button
								type="button"
								class="flex w-full items-center gap-2 text-left"
								onclick={(event) => {
									event.stopPropagation();
									openDelivery(delivery.id);
								}}
							>
								{#if delivery.unread}
									<span class="size-1.5 shrink-0 rounded-full bg-blue-600"></span>
									<span class="sr-only">Unread.</span>
								{/if}
								<span class="min-w-0 flex-1">
									<!-- Below md the publisher and date move into this cell. -->
									<span class="flex items-center gap-1 text-xs text-muted-foreground md:hidden">
										<span
											class={cn('truncate', delivery.unread && 'font-semibold text-foreground')}
										>
											{delivery.publisher}
										</span>
										{#if delivery.promotion.publisher.verified}
											<BadgeCheckIcon
												class="size-3 shrink-0 text-emerald-700 dark:text-emerald-400"
												aria-hidden="true"
											/>
										{/if}
										<span class="ml-auto shrink-0">{delivery.date}</span>
									</span>
									<span class="block truncate">
										<span class={cn(delivery.unread && 'font-semibold')}>{delivery.title}</span>
										<span class="hidden text-muted-foreground md:inline"
											>— {delivery.preheader}</span
										>
									</span>
									<span class="block truncate text-muted-foreground md:hidden">
										{delivery.preheader}
									</span>
								</span>
							</button>
						</Table.Cell>
						<Table.Cell onclick={(event) => event.stopPropagation()}>
							<Button
								variant="ghost"
								size="icon-sm"
								aria-label={delivery.favorite ? 'Remove from favorites' : 'Add to favorites'}
								aria-pressed={delivery.favorite}
								onclick={() => inbox.toggle(delivery.id, 'favorite')}
							>
								<StarIcon
									class={cn(
										delivery.favorite ? 'fill-amber-500 text-amber-500' : 'text-muted-foreground/50'
									)}
								/>
							</Button>
						</Table.Cell>
						<Table.Cell class="hidden pr-4 text-right text-muted-foreground md:table-cell">
							{delivery.date}
						</Table.Cell>
					</Table.Row>
				{:else}
					<Table.Row>
						<Table.Cell colspan={5} class="h-24 text-center text-muted-foreground">
							Nothing here.
						</Table.Cell>
					</Table.Row>
				{/each}
			</Table.Body>
		</Table.Root>
	</ScrollArea>

	<Sheet.Root bind:open={() => inbox.opened !== null, (open) => !open && inbox.close()}>
		<Sheet.Content
			side="right"
			class="gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-2xl"
		>
			<Sheet.Header class="sr-only">
				<Sheet.Title>{inbox.opened?.title ?? 'Promotion'}</Sheet.Title>
				<Sheet.Description>From {inbox.opened?.publisher}</Sheet.Description>
			</Sheet.Header>
			<Reader {inbox} closable={false} class="pt-8" />
		</Sheet.Content>
	</Sheet.Root>
</InboxShell>
