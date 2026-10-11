<!--
	02 Inbox · Option 2: Two-line cards with folder tabs

	Mobbin references (researched through the Mobbin MCP):
	- Front — https://mobbin.com/screens/a25fd5f3-a74a-4abc-b5f5-11b38cb684fa
	  Taken: a narrow column of two-line message cards with tabs above it, leaving most of the
	  width to the open message.
	- Cloaked — https://mobbin.com/screens/081f50d8-6969-47f6-9483-e94a95c3d3ef
	  Taken: avatar-led cards grouped by day, sender and time on the first line, subject below.
-->
<script lang="ts">
	import SearchIcon from '@lucide/svelte/icons/search';
	import StarIcon from '@lucide/svelte/icons/star';
	import BadgeCheckIcon from '@lucide/svelte/icons/badge-check';
	import EllipsisIcon from '@lucide/svelte/icons/ellipsis';
	import * as Avatar from '$lib/components/ui/avatar/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import { ScrollArea } from '$lib/components/ui/scroll-area/index.js';
	import * as Tabs from '$lib/components/ui/tabs/index.js';
	import { cn } from '$lib/utils.js';
	import { groupByDate } from '$designs/mock/data';
	import { InboxState, folders, type Folder } from './parts/inbox-state.svelte';
	import InboxShell from './parts/inbox-shell.svelte';
	import Reader from './parts/reader.svelte';

	const inbox = new InboxState();
</script>

<InboxShell>
	<div class="flex min-h-0 flex-1">
		<div class="flex w-full shrink-0 flex-col border-r md:w-96">
			<div class="space-y-2 border-b p-3">
				<div class="relative">
					<SearchIcon
						class="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
					/>
					<Input class="pl-8" placeholder="Search promotions" aria-label="Search inbox" />
				</div>
				<Tabs.Root value={inbox.folder} onValueChange={(value) => (inbox.folder = value as Folder)}>
					<Tabs.List class="w-full" aria-label="Folders">
						{#each folders as folder (folder.value)}
							<Tabs.Trigger value={folder.value}>
								{folder.label}
								{#if folder.value === 'unread' && inbox.count('unread')}
									<span class="text-muted-foreground">{inbox.count('unread')}</span>
								{/if}
							</Tabs.Trigger>
						{/each}
					</Tabs.List>
				</Tabs.Root>
			</div>

			<ScrollArea class="min-h-0 flex-1">
				{#each groupByDate(inbox.visible) as group (group.label)}
					<h2 class="px-4 pt-4 pb-1 text-xs font-medium text-muted-foreground">{group.label}</h2>
					<ul class="space-y-1 px-2">
						{#each group.items as delivery (delivery.id)}
							<li class="group/card relative">
								<button
									type="button"
									class={cn(
										'flex w-full gap-3 rounded-lg p-2.5 text-left hover:bg-accent/60',
										delivery.id === inbox.openId && 'bg-accent'
									)}
									aria-current={delivery.id === inbox.openId ? 'true' : undefined}
									onclick={() => inbox.open(delivery.id)}
								>
									<Avatar.Root class="mt-0.5 size-9">
										<Avatar.Fallback class="{delivery.art} text-xs font-semibold text-stone-900">
											{delivery.initials}
										</Avatar.Fallback>
									</Avatar.Root>
									<span class="min-w-0 flex-1">
										<span class="flex items-center gap-1 text-xs text-muted-foreground">
											<span
												class={cn('truncate', delivery.unread && 'font-semibold text-foreground')}
											>
												{delivery.publisher}
											</span>
											{#if delivery.promotion.publisher.verified}
												<BadgeCheckIcon
													class="size-3.5 shrink-0 text-emerald-700 dark:text-emerald-400"
													aria-label="Verified"
												/>
											{/if}
											<span class="ml-auto shrink-0 pr-6">{delivery.date}</span>
										</span>
										<span
											class={cn(
												'mt-0.5 block truncate text-sm',
												delivery.unread && 'font-semibold'
											)}
										>
											{delivery.title}
										</span>
										<span class="flex items-center gap-2 text-sm text-muted-foreground">
											<span class="truncate">{delivery.preheader}</span>
											<span class="ml-auto flex shrink-0 items-center gap-1.5">
												{#if delivery.favorite}
													<StarIcon class="size-3.5 fill-amber-500 text-amber-500" />
													<span class="sr-only">Favorite.</span>
												{/if}
												{#if delivery.unread}
													<span class="size-2 rounded-full bg-blue-600"></span>
													<span class="sr-only">Unread.</span>
												{/if}
											</span>
										</span>
									</span>
								</button>
								<DropdownMenu.Root>
									<DropdownMenu.Trigger>
										{#snippet child({ props })}
											<Button
												{...props}
												variant="ghost"
												size="icon-sm"
												class="absolute top-1.5 right-1.5 size-6"
												aria-label="Actions for {delivery.title}"
											>
												<EllipsisIcon />
											</Button>
										{/snippet}
									</DropdownMenu.Trigger>
									<DropdownMenu.Content align="end" class="w-44">
										<DropdownMenu.Item onclick={() => inbox.toggle(delivery.id, 'unread')}>
											Mark as {delivery.unread ? 'read' : 'unread'}
										</DropdownMenu.Item>
										<DropdownMenu.Item onclick={() => inbox.toggle(delivery.id, 'favorite')}>
											{delivery.favorite ? 'Remove favorite' : 'Add to favorites'}
										</DropdownMenu.Item>
										<DropdownMenu.Item onclick={() => inbox.toggle(delivery.id, 'archived')}>
											{delivery.archived ? 'Unarchive' : 'Archive'}
										</DropdownMenu.Item>
										<DropdownMenu.Separator />
										<DropdownMenu.Item>Hide</DropdownMenu.Item>
										<DropdownMenu.Item variant="destructive">Report</DropdownMenu.Item>
									</DropdownMenu.Content>
								</DropdownMenu.Root>
							</li>
						{/each}
					</ul>
				{:else}
					<p class="p-8 text-center text-sm text-muted-foreground">Nothing here.</p>
				{/each}
			</ScrollArea>
		</div>
		<Reader {inbox} closable={false} class="hidden min-w-0 flex-1 md:flex" />
	</div>
</InboxShell>
