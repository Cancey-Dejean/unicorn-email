<!--
	02 Inbox · Option 1: Compact rows with hover actions

	Mobbin references (researched through the Mobbin MCP):
	- Superhuman Mail — https://mobbin.com/screens/8df679bd-12c9-4357-ae31-9782d80ac83f
	  Taken: one-line rows grouped by date; quick actions replace the date on the hovered row.
	- Proton — https://mobbin.com/screens/a6838f9e-79d2-427c-bb4a-35e7e932d55c
	  Taken: star toggle at the start of every row; All / Unread style filter chips above the list.
-->
<script lang="ts">
	import SearchIcon from '@lucide/svelte/icons/search';
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import StarIcon from '@lucide/svelte/icons/star';
	import ArchiveIcon from '@lucide/svelte/icons/archive';
	import MailIcon from '@lucide/svelte/icons/mail';
	import MailOpenIcon from '@lucide/svelte/icons/mail-open';
	import EyeOffIcon from '@lucide/svelte/icons/eye-off';
	import { Button } from '$lib/components/ui/button/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import * as Resizable from '$lib/components/ui/resizable/index.js';
	import { ScrollArea } from '$lib/components/ui/scroll-area/index.js';
	import * as ToggleGroup from '$lib/components/ui/toggle-group/index.js';
	import { cn } from '$lib/utils.js';
	import { groupByDate } from '$designs/mock/data';
	import { InboxState, type Folder } from './parts/inbox-state.svelte';
	import InboxShell from './parts/inbox-shell.svelte';
	import Reader from './parts/reader.svelte';

	const inbox = new InboxState();
	const filters: { value: Folder; label: string }[] = [
		{ value: 'inbox', label: 'All' },
		{ value: 'unread', label: 'Unread' },
		{ value: 'favorites', label: 'Favorites' }
	];
</script>

<InboxShell>
	{#snippet actions()}
		<div class="relative hidden sm:block">
			<SearchIcon class="absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-muted-foreground" />
			<Input class="h-8 w-44 pl-7" placeholder="Search" aria-label="Search inbox" />
		</div>
		<Button variant="outline" size="sm">All publishers <ChevronDownIcon /></Button>
	{/snippet}

	<Resizable.PaneGroup direction="horizontal" class="min-h-0 flex-1">
		<Resizable.Pane defaultSize={50} minSize={30}>
			<div class="flex h-full flex-col">
				<div class="border-b px-4 py-2">
					<ToggleGroup.Root
						type="single"
						size="sm"
						variant="outline"
						value={inbox.folder}
						onValueChange={(value) => value && (inbox.folder = value as Folder)}
						aria-label="Filter messages"
					>
						{#each filters as filter (filter.value)}
							<ToggleGroup.Item value={filter.value}>
								{filter.label}
								<span class="text-muted-foreground">{inbox.count(filter.value)}</span>
							</ToggleGroup.Item>
						{/each}
					</ToggleGroup.Root>
				</div>
				<ScrollArea class="min-h-0 flex-1">
					{#each groupByDate(inbox.visible) as group (group.label)}
						<h2 class="px-4 pt-5 pb-1.5 text-xs font-medium text-muted-foreground">
							{group.label}
						</h2>
						<ul>
							{#each group.items as delivery (delivery.id)}
								<li
									class={cn(
										'group/row relative flex items-center text-sm hover:bg-accent/60',
										delivery.id === inbox.openId && 'bg-accent'
									)}
								>
									<span
										class={cn(
											'ml-3 size-1.5 shrink-0 rounded-full',
											delivery.unread && 'bg-blue-600'
										)}
									></span>
									<Button
										variant="ghost"
										size="icon-sm"
										class="ml-1 shrink-0"
										aria-label={delivery.favorite ? 'Remove from favorites' : 'Add to favorites'}
										aria-pressed={delivery.favorite}
										onclick={() => inbox.toggle(delivery.id, 'favorite')}
									>
										<StarIcon
											class={cn(
												delivery.favorite
													? 'fill-amber-500 text-amber-500'
													: 'text-muted-foreground/50'
											)}
										/>
									</Button>
									<button
										type="button"
										class="flex min-w-0 flex-1 items-center gap-3 py-2 pr-4 pl-1 text-left"
										aria-current={delivery.id === inbox.openId ? 'true' : undefined}
										onclick={() => inbox.open(delivery.id)}
									>
										{#if delivery.unread}<span class="sr-only">Unread.</span>{/if}
										<span
											class={cn(
												'w-36 shrink-0 truncate',
												delivery.unread ? 'font-semibold' : 'text-muted-foreground'
											)}
										>
											{delivery.publisher}
										</span>
										<span class="min-w-0 flex-1 truncate">
											<span class={cn(delivery.unread && 'font-semibold')}>{delivery.title}</span>
											<span class="text-muted-foreground">{delivery.preheader}</span>
										</span>
										<span
											class="w-16 shrink-0 text-right text-xs text-muted-foreground group-focus-within/row:invisible group-hover/row:invisible"
										>
											{delivery.date}
										</span>
									</button>
									<!-- Quick actions take the place of the date on hover or keyboard focus. -->
									<div
										class="absolute inset-y-0 right-2 hidden items-center group-focus-within/row:flex group-hover/row:flex"
									>
										<Button
											variant="ghost"
											size="icon-sm"
											aria-label={delivery.unread ? 'Mark as read' : 'Mark as unread'}
											onclick={() => inbox.toggle(delivery.id, 'unread')}
										>
											{#if delivery.unread}<MailOpenIcon />{:else}<MailIcon />{/if}
										</Button>
										<Button
											variant="ghost"
											size="icon-sm"
											aria-label="Archive"
											onclick={() => inbox.toggle(delivery.id, 'archived')}
										>
											<ArchiveIcon />
										</Button>
										<Button variant="ghost" size="icon-sm" aria-label="Hide"><EyeOffIcon /></Button>
									</div>
								</li>
							{/each}
						</ul>
					{:else}
						<p class="p-8 text-center text-sm text-muted-foreground">Nothing here.</p>
					{/each}
				</ScrollArea>
			</div>
		</Resizable.Pane>
		<Resizable.Handle aria-label="Resize panels" />
		<Resizable.Pane defaultSize={50} minSize={30}><Reader {inbox} /></Resizable.Pane>
	</Resizable.PaneGroup>
</InboxShell>
