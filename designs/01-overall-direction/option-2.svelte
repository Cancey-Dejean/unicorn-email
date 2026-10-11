<!--
	01 Overall direction · Option 2: Editorial feed

	Mobbin references (researched through the Mobbin MCP):
	- Substack — https://mobbin.com/screens/a73e691c-0ab5-4bfd-b0b6-7e4323728b03
	  Taken: slim sidebar, single centred column, publication name leading each row, thumbnail on
	  the right, unread dot beside the date, filter tabs instead of a folder tree.
	- Hashnode — https://mobbin.com/screens/5bb91bec-6f5a-40ab-a791-353c0c742fe3
	  Taken: avatar line above the headline, save action on the row.
-->
<script lang="ts">
	import InboxIcon from '@lucide/svelte/icons/inbox';
	import StarIcon from '@lucide/svelte/icons/star';
	import ArchiveIcon from '@lucide/svelte/icons/archive';
	import CompassIcon from '@lucide/svelte/icons/compass';
	import UsersIcon from '@lucide/svelte/icons/users';
	import SearchIcon from '@lucide/svelte/icons/search';
	import Maximize2Icon from '@lucide/svelte/icons/maximize-2';
	import BadgeCheckIcon from '@lucide/svelte/icons/badge-check';
	import * as Avatar from '$lib/components/ui/avatar/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import { Separator } from '$lib/components/ui/separator/index.js';
	import * as Tabs from '$lib/components/ui/tabs/index.js';
	import { cn } from '$lib/utils.js';
	import { deliveries, publisherNames, unreadCount } from '$designs/mock/data';

	const nav = [
		{ name: 'Inbox', icon: InboxIcon, active: true },
		{ name: 'Favorites', icon: StarIcon },
		{ name: 'Archive', icon: ArchiveIcon },
		{ name: 'Discover', icon: CompassIcon },
		{ name: 'Subscriptions', icon: UsersIcon }
	];
</script>

<div class="mx-auto flex min-h-svh max-w-6xl bg-background">
	<aside class="sticky top-0 hidden h-svh w-52 shrink-0 flex-col px-3 py-6 md:flex">
		<p class="px-3 font-serif text-2xl font-semibold tracking-tight">Email Mark</p>
		<nav aria-label="Main" class="mt-8 flex flex-col gap-1">
			{#each nav as item (item.name)}
				<Button
					variant={item.active ? 'secondary' : 'ghost'}
					class="justify-start"
					aria-current={item.active ? 'page' : undefined}
				>
					<item.icon />{item.name}
				</Button>
			{/each}
		</nav>
		<div class="mt-auto flex items-center gap-2 px-3 text-sm">
			<Avatar.Root class="size-8"><Avatar.Fallback class="text-xs">JD</Avatar.Fallback></Avatar.Root
			>
			Jane Doe
		</div>
	</aside>

	<main class="min-w-0 flex-1 px-4 py-6 sm:px-8">
		<div class="mx-auto max-w-2xl">
			<div class="flex items-center justify-between gap-4">
				<Tabs.Root value="all">
					<Tabs.List>
						<Tabs.Trigger value="all">All</Tabs.Trigger>
						<Tabs.Trigger value="unread">Unread {unreadCount}</Tabs.Trigger>
						<Tabs.Trigger value="favorites">Favorites</Tabs.Trigger>
					</Tabs.List>
				</Tabs.Root>
				<Button variant="outline" size="sm"><SearchIcon /> Search</Button>
			</div>

			{#each deliveries as delivery, index (delivery.id)}
				{#if index > 0}<Separator />{/if}
				<article class="flex gap-5 py-6">
					<div class="min-w-0 flex-1">
						<div
							class="flex items-center gap-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase"
						>
							<Avatar.Root class="size-5 rounded">
								<Avatar.Fallback class="{delivery.art} rounded text-[9px] text-stone-900">
									{delivery.initials}
								</Avatar.Fallback>
							</Avatar.Root>
							<span class="truncate">{delivery.publisher}</span>
							<span class="ml-auto font-normal tracking-normal normal-case">{delivery.date}</span>
							{#if delivery.unread}
								<span class="size-2 rounded-full bg-blue-600"></span>
								<span class="sr-only">Unread</span>
							{/if}
						</div>
						<h2
							class={cn(
								'mt-2 font-serif text-xl leading-snug',
								delivery.unread ? 'font-semibold' : 'font-medium text-muted-foreground'
							)}
						>
							{delivery.title}
						</h2>
						<p class="mt-1 line-clamp-2 text-muted-foreground">{delivery.preheader}</p>
						<div class="mt-2 -ml-2.5 flex">
							<Button variant="ghost" size="sm">
								<StarIcon class={cn(delivery.favorite && 'fill-amber-500 text-amber-500')} />
								{delivery.favorite ? 'Favorited' : 'Favorite'}
							</Button>
							<Button variant="ghost" size="sm"><ArchiveIcon /> Archive</Button>
							<Button variant="ghost" size="sm"><Maximize2Icon /> Full screen</Button>
						</div>
					</div>
					<div class="{delivery.art} h-24 w-32 shrink-0 rounded-lg sm:h-28 sm:w-40"></div>
				</article>
			{/each}
		</div>
	</main>

	<aside class="sticky top-0 hidden h-svh w-60 shrink-0 px-4 py-6 xl:block">
		<p class="text-xs font-semibold tracking-widest text-muted-foreground uppercase">Following</p>
		<ul class="mt-3 space-y-3 text-sm">
			{#each publisherNames as publisher (publisher)}
				<li class="flex items-center justify-between">
					{publisher}
					<BadgeCheckIcon
						class="size-4 text-emerald-700 dark:text-emerald-400"
						aria-label="Verified"
					/>
				</li>
			{/each}
		</ul>
	</aside>
</div>
