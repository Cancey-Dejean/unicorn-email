'use client';

// 04 Search, subscriptions and discover · Option 1: Filter chips, toggle list, card grid
//
// Mobbin references (researched through the Mobbin MCP):
// - Notion Mail — https://mobbin.com/screens/6a74e906-9ac9-49ca-bc5b-a9f614532f3a
//   Taken: active filters shown as removable chips in a row above the list.
// - Amazon — https://mobbin.com/screens/8039c073-9a1d-467f-87d7-2dfeee9a4754
//   Taken: subscriptions as plain rows with frequency and an on / off switch at the end.
// - Kit — https://mobbin.com/screens/87858c1b-f700-4c71-b9d3-967410d553a3
//   Taken: discover as a grid of cards with avatar, name and a short description, filters above.
import { ChevronDownIcon, SearchIcon, XIcon } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Switch } from '@/components/ui/switch';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { InboxShell } from '@/designs/02-inbox/parts/inbox-shell';
import { allPublishers, publisherCategories } from '@/designs/mock/data';
import { ConfirmDialog } from './parts/confirm-dialog';
import { PublisherAvatar } from './parts/publisher-avatar';
import {
	followerCount,
	lastReceived,
	receivedCount,
	unfollowNote,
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

export default function ChipsTogglesCards() {
	// Starts mid-search so the filter chips are visible.
	const publishers = usePublishers({ query: 'sale', publisherFilter: 'kiln-ceramics' });
	const [surface, setSurface] = useState<Surface>('search');
	const [category, setCategory] = useState('All');

	const filteredPublisher = allPublishers.find((p) => p.slug === publishers.publisherFilter);
	const discoverable = publishers.suggested.filter(
		(p) => category === 'All' || p.category === category
	);
	const resultCount = publishers.results.length;

	return (
		<>
			<InboxShell
				title={titles[surface]}
				actions={<SurfaceTabs value={surface} onChange={setSurface} />}
			>
				{surface === 'search' ? (
					<>
						<div className="space-y-2 border-b px-4 py-3">
							<div className="relative">
								<SearchIcon className="absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
								<Input
									className="ps-8"
									placeholder="Search promotions and publishers"
									aria-label="Search inbox"
									value={publishers.query}
									onChange={(event) => publishers.setQuery(event.target.value)}
								/>
							</div>
							<div className="flex flex-wrap items-center gap-1.5">
								<DropdownMenu>
									<DropdownMenuTrigger
										render={<Button variant="outline" size="sm" className="border-dashed" />}
									>
										Publisher <ChevronDownIcon />
									</DropdownMenuTrigger>
									<DropdownMenuContent align="start" className="w-56">
										{publishers.followed.map((publisher) => (
											<DropdownMenuItem
												key={publisher.slug}
												onClick={() => publishers.setPublisherFilter(publisher.slug)}
											>
												<PublisherAvatar publisher={publisher} className="size-5" />
												{publisher.name}
											</DropdownMenuItem>
										))}
									</DropdownMenuContent>
								</DropdownMenu>
								<Button
									variant={publishers.unreadOnly ? 'secondary' : 'outline'}
									size="sm"
									className="border-dashed"
									aria-pressed={publishers.unreadOnly}
									onClick={() => publishers.setUnreadOnly(!publishers.unreadOnly)}
								>
									Unread
								</Button>
								{filteredPublisher ? (
									<Badge variant="secondary" className="h-8 gap-1.5 pe-1">
										From: {filteredPublisher.name}
										<Button
											variant="ghost"
											size="icon-sm"
											className="size-6"
											aria-label="Remove publisher filter"
											onClick={() => publishers.setPublisherFilter(null)}
										>
											<XIcon />
										</Button>
									</Badge>
								) : null}
								{publishers.hasFilters ? (
									<Button variant="ghost" size="sm" onClick={() => publishers.clearFilters()}>
										Clear all
									</Button>
								) : null}
								<span className="ms-auto text-sm text-muted-foreground" aria-live="polite">
									{resultCount} {resultCount === 1 ? 'result' : 'results'}
								</span>
							</div>
						</div>
						<ScrollArea className="min-h-0 flex-1">
							<ResultRows deliveries={publishers.results} />
						</ScrollArea>
					</>
				) : surface === 'subscriptions' ? (
					<div className="min-h-0 flex-1 overflow-y-auto">
						<div className="mx-auto max-w-3xl px-4 py-8">
							<h2 className="text-lg font-semibold">Publishers you follow</h2>
							<p className="mt-1 text-sm text-muted-foreground">{unfollowNote}</p>
							<ul className="mt-6 divide-y rounded-lg border">
								{allPublishers
									.filter((p) => publishers.isFollowing(p) || receivedCount(p) > 0)
									.map((publisher) => (
										<li key={publisher.slug} className="flex items-center gap-3 p-3">
											<PublisherAvatar publisher={publisher} className="size-10" />
											<div className="min-w-0 flex-1 text-sm">
												<PublisherAvatar publisher={publisher} className="hidden" showName />
												<p className="truncate text-muted-foreground">
													{publisher.cadence} · last promotion {lastReceived(publisher)}
												</p>
											</div>
											<span className="text-sm text-muted-foreground max-sm:sr-only">
												{publishers.isFollowing(publisher) ? 'Following' : 'Not following'}
											</span>
											<Switch
												checked={publishers.isFollowing(publisher)}
												onCheckedChange={(checked) =>
													checked ? publishers.follow(publisher) : publishers.unfollow(publisher)
												}
												aria-label={`Follow ${publisher.name}`}
											/>
										</li>
									))}
							</ul>
						</div>
					</div>
				) : (
					<div className="min-h-0 flex-1 overflow-y-auto">
						<div className="p-4 lg:p-6">
							<ToggleGroup
								variant="outline"
								size="sm"
								spacing={0}
								value={[category]}
								onValueChange={(value) => value[0] && setCategory(value[0])}
								aria-label="Category"
								className="flex-wrap"
							>
								{['All', ...publisherCategories].map((option) => (
									<ToggleGroupItem key={option} value={option}>
										{option}
									</ToggleGroupItem>
								))}
							</ToggleGroup>
							<ul className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
								{discoverable.length === 0 ? (
									<li className="col-span-full p-10 text-center text-sm text-muted-foreground">
										You follow every publisher in this category.
									</li>
								) : null}
								{discoverable.map((publisher) => (
									<li key={publisher.slug}>
										<Card className="h-full">
											<CardHeader>
												<PublisherAvatar publisher={publisher} className="size-12" />
												<CardTitle className="mt-2">
													<PublisherAvatar publisher={publisher} className="hidden" showName />
												</CardTitle>
												<CardDescription>{publisher.description}</CardDescription>
											</CardHeader>
											<CardFooter className="mt-auto justify-between gap-2">
												<span className="text-xs text-muted-foreground">
													{publisher.category} · {followerCount(publisher)}
												</span>
												<Button
													size="sm"
													onClick={() => publishers.setConfirming({ publisher, action: 'follow' })}
												>
													Follow
												</Button>
											</CardFooter>
										</Card>
									</li>
								))}
							</ul>
						</div>
					</div>
				)}
			</InboxShell>
			<ConfirmDialog publishers={publishers} />
		</>
	);
}
