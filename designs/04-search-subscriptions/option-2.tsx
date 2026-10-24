'use client';

// 04 Search, subscriptions and discover · Option 2: Command palette, table, featured banners
//
// Mobbin references (researched through the Mobbin MCP):
// - Vapi — https://mobbin.com/screens/593d7acd-2e16-4365-bcd6-02ce52f48f3b
//   Taken: search as a command palette over the page, results grouped under headings.
// - Proton — https://mobbin.com/screens/cc534947-6feb-48d4-8128-bd982d353602
//   Taken: subscriptions as one dense settings list with how often each one sends.
// - Ghost — https://mobbin.com/screens/4fec3d09-bcaf-430e-8a46-fe488ed2eb51
//   Taken: discover as large featured cards led by artwork, with audience size at the bottom.
import { SearchIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
	Command,
	CommandDialog,
	CommandEmpty,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
	CommandSeparator
} from '@/components/ui/command';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow
} from '@/components/ui/table';
import { cn } from '@/lib/utils';
import { InboxShell } from '@/designs/02-inbox/parts/inbox-shell';
import { deliveries } from '@/designs/mock/data';
import { ConfirmDialog } from './parts/confirm-dialog';
import { PublisherAvatar } from './parts/publisher-avatar';
import {
	followConsent,
	followerCount,
	lastReceived,
	receivedCount,
	searchPublishers,
	usePublishers,
	type Surface
} from './parts/publishers-state';
import { ResultRows } from './parts/result-rows';
import { SurfaceTabs } from './parts/surface-tabs';

const titles: Record<Surface, string> = {
	search: 'Inbox',
	subscriptions: 'Subscriptions',
	discover: 'Discover'
};

export default function PaletteTableBanners() {
	const publishers = usePublishers();
	const [surface, setSurface] = useState<Surface>('search');
	const [paletteOpen, setPaletteOpen] = useState(true);
	const matchingPublishers = searchPublishers(publishers.query).slice(0, 5);

	return (
		<>
			<InboxShell
				title={titles[surface]}
				actions={
					<>
						<Button
							variant="outline"
							size="sm"
							className="text-muted-foreground"
							onClick={() => setPaletteOpen(true)}
						>
							<SearchIcon /> Search
							<kbd className="rounded border bg-muted px-1 font-sans text-[10px]">⌘K</kbd>
						</Button>
						<SurfaceTabs value={surface} onChange={setSurface} />
					</>
				}
			>
				{surface === 'search' ? (
					// The inbox stays as it is; search happens in the palette above it.
					<ScrollArea className="min-h-0 flex-1">
						<ResultRows deliveries={deliveries} />
					</ScrollArea>
				) : surface === 'subscriptions' ? (
					<ScrollArea className="min-h-0 flex-1">
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead className="ps-4">Publisher</TableHead>
									<TableHead className="max-md:hidden">Sends</TableHead>
									<TableHead className="max-md:hidden">Last promotion</TableHead>
									<TableHead className="text-end max-sm:hidden">Received</TableHead>
									<TableHead className="pe-4 text-end">
										<span className="sr-only">Actions</span>
									</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{publishers.followed.length === 0 ? (
									<TableRow>
										<TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
											You are not following anyone yet. Find publishers in Discover.
										</TableCell>
									</TableRow>
								) : null}
								{publishers.followed.map((publisher) => (
									<TableRow key={publisher.slug}>
										<TableCell className="ps-4">
											<PublisherAvatar publisher={publisher} className="size-7" showName />
										</TableCell>
										<TableCell className="text-muted-foreground max-md:hidden">
											{publisher.cadence}
										</TableCell>
										<TableCell className="text-muted-foreground max-md:hidden">
											{lastReceived(publisher)}
										</TableCell>
										<TableCell className="text-end tabular-nums max-sm:hidden">
											{receivedCount(publisher)}
										</TableCell>
										<TableCell className="pe-4 text-end">
											<Button
												variant="outline"
												size="sm"
												onClick={() => publishers.setConfirming({ publisher, action: 'unfollow' })}
											>
												Unfollow
											</Button>
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					</ScrollArea>
				) : (
					<ScrollArea className="min-h-0 flex-1">
						<div className="mx-auto max-w-5xl p-4 lg:p-8">
							<h2 className="text-2xl font-semibold tracking-tight">Featured publishers</h2>
							<ul className="mt-6 grid gap-6 md:grid-cols-2">
								{publishers.suggested.length === 0 ? (
									<li className="col-span-full p-10 text-center text-sm text-muted-foreground">
										You follow every featured publisher.
									</li>
								) : null}
								{publishers.suggested.map((publisher) => (
									<li key={publisher.slug} className="overflow-hidden rounded-xl border">
										<div className={cn(publisher.art, 'relative h-36')}>
											<span className="absolute start-4 bottom-3 rounded-full bg-background/90 px-2.5 py-1 text-xs font-medium">
												{publisher.category}
											</span>
										</div>
										<div className="p-4">
											<h3 className="text-lg">
												<PublisherAvatar publisher={publisher} className="hidden" showName />
											</h3>
											<p className="mt-1 text-sm text-muted-foreground">{publisher.description}</p>
											<div className="mt-4 flex items-center justify-between gap-3">
												<span className="text-sm font-medium">{followerCount(publisher)}</span>
												<Button size="sm" onClick={() => publishers.follow(publisher)}>
													Follow
												</Button>
											</div>
											{/* Consent sits beside the button instead of in a dialog. */}
											<p className="mt-3 border-t pt-3 text-xs text-muted-foreground">
												{followConsent(publisher.name)}
											</p>
										</div>
									</li>
								))}
							</ul>
						</div>
					</ScrollArea>
				)}
			</InboxShell>

			<CommandDialog
				open={paletteOpen}
				onOpenChange={setPaletteOpen}
				title="Search"
				description="Search promotions and publishers"
			>
				<Command shouldFilter={false}>
					<CommandInput
						placeholder="Search promotions and publishers…"
						value={publishers.query}
						onValueChange={publishers.setQuery}
					/>
					<CommandList>
						<CommandEmpty>Nothing matches “{publishers.query}”.</CommandEmpty>
						{publishers.results.length ? (
							<CommandGroup heading="Promotions">
								{publishers.results.slice(0, 5).map((delivery) => (
									<CommandItem
										key={delivery.id}
										value={`delivery-${delivery.id}`}
										onSelect={() => setPaletteOpen(false)}
									>
										<PublisherAvatar publisher={delivery.promotion.publisher} className="size-6" />
										<span className="min-w-0 flex-1 truncate">{delivery.title}</span>
										<span className="text-xs text-muted-foreground">
											{delivery.publisher} · {delivery.date}
										</span>
									</CommandItem>
								))}
							</CommandGroup>
						) : null}
						{matchingPublishers.length ? (
							<>
								<CommandSeparator />
								<CommandGroup heading="Publishers">
									{matchingPublishers.map((publisher) => (
										<CommandItem
											key={publisher.slug}
											value={`publisher-${publisher.slug}`}
											onSelect={() => setPaletteOpen(false)}
										>
											<PublisherAvatar publisher={publisher} className="size-6" showName />
											<span className="ms-auto text-xs text-muted-foreground">
												{publishers.isFollowing(publisher) ? 'Show only in inbox' : 'Not following'}
											</span>
										</CommandItem>
									))}
								</CommandGroup>
							</>
						) : null}
					</CommandList>
				</Command>
			</CommandDialog>

			<ConfirmDialog publishers={publishers} />
		</>
	);
}
