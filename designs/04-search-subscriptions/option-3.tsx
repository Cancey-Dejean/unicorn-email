'use client';

// 04 Search, subscriptions and discover · Option 3: One publishers hub with profiles
//
// Mobbin references (researched through the Mobbin MCP):
// - Contra — https://mobbin.com/screens/6f8b6384-bc09-46b6-b106-797bc7d433a0
//   Taken: one wide search field with a toggle beside it to switch what is being searched.
// - Front — https://mobbin.com/screens/c6ee2604-e9d3-4109-ab3f-3c1cfbc95a17
//   Taken: a list on the left with the selected item's detail beside it; result count above.
// - Maze — https://mobbin.com/screens/a0e8e7e9-6f03-422f-aaa6-24786af0e4b9
//   Taken: preferences grouped under headings with a short explanation under each title.
import { ListFilterIcon, SearchIcon } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { cn } from '@/lib/utils';
import { InboxShell } from '@/designs/02-inbox/parts/inbox-shell';
import { allDeliveries, type Publisher } from '@/designs/mock/data';
import { PublisherAvatar } from './parts/publisher-avatar';
import {
	followConsent,
	followerCount,
	searchPublishers,
	unfollowNote,
	usePublishers
} from './parts/publishers-state';
import { ResultRows } from './parts/result-rows';

type Scope = 'promotions' | 'publishers';

const recent = (publisher: Publisher) =>
	allDeliveries.filter((d) => d.promotion.publisher.slug === publisher.slug);

export default function PublishersHub() {
	const publishers = usePublishers();
	// One search field for the whole app; the toggle picks what it searches.
	const [scope, setScope] = useState<Scope>('publishers');
	const [selectedSlug, setSelectedSlug] = useState('saltmarsh-bakery');

	const matching = searchPublishers(publishers.query);
	const sections = [
		{ label: 'Following', items: matching.filter((p) => publishers.isFollowing(p)) },
		{ label: 'Suggested for you', items: matching.filter((p) => !publishers.isFollowing(p)) }
	];
	const selected = matching.find((p) => p.slug === selectedSlug) ?? matching[0];
	const selectedRecent = selected ? recent(selected) : [];

	return (
		<InboxShell title={scope === 'promotions' ? 'Inbox' : 'Publishers'}>
			<div className="flex items-center gap-2 border-b px-4 py-3">
				<div className="relative flex-1">
					<SearchIcon className="absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
					<Input
						className="ps-8"
						placeholder={scope === 'promotions' ? 'Search promotions' : 'Search publishers'}
						aria-label="Search"
						value={publishers.query}
						onChange={(event) => publishers.setQuery(event.target.value)}
					/>
				</div>
				<ToggleGroup
					variant="outline"
					spacing={0}
					value={[scope]}
					onValueChange={(value) => {
						if (value[0] === 'promotions' || value[0] === 'publishers') setScope(value[0]);
					}}
					aria-label="Search in"
				>
					<ToggleGroupItem value="promotions">Promotions</ToggleGroupItem>
					<ToggleGroupItem value="publishers">Publishers</ToggleGroupItem>
				</ToggleGroup>
			</div>

			{scope === 'promotions' ? (
				<>
					<p className="border-b px-4 py-2 text-sm text-muted-foreground" aria-live="polite">
						{publishers.results.length}{' '}
						{publishers.results.length === 1 ? 'promotion' : 'promotions'}
						{publishers.publisherFilter ? (
							<>
								{' '}
								from {selected?.name}{' '}
								<Button
									variant="link"
									size="sm"
									className="h-auto p-0"
									onClick={() => publishers.setPublisherFilter(null)}
								>
									Show all publishers
								</Button>
							</>
						) : null}
					</p>
					<ScrollArea className="min-h-0 flex-1">
						<ResultRows deliveries={publishers.results} />
					</ScrollArea>
				</>
			) : (
				<div className="flex min-h-0 flex-1">
					<ScrollArea className="w-full shrink-0 border-e md:w-80">
						{sections.map((section) =>
							section.items.length ? (
								<section key={section.label}>
									<h2 className="px-4 pt-4 pb-1 text-xs font-medium text-muted-foreground">
										{section.label} · {section.items.length}
									</h2>
									<ul className="px-2">
										{section.items.map((publisher) => (
											<li key={publisher.slug}>
												<button
													type="button"
													className={cn(
														'flex w-full items-center gap-3 rounded-lg p-2 text-start text-sm hover:bg-accent/60',
														publisher.slug === selected?.slug && 'bg-accent'
													)}
													aria-current={publisher.slug === selected?.slug ? 'true' : undefined}
													aria-label={publisher.name}
													onClick={() => setSelectedSlug(publisher.slug)}
												>
													<PublisherAvatar publisher={publisher} />
													<span className="min-w-0 flex-1">
														<PublisherAvatar publisher={publisher} className="hidden" showName />
														<span className="block truncate text-xs text-muted-foreground">
															{publisher.category} · {publisher.cadence}
														</span>
													</span>
												</button>
											</li>
										))}
									</ul>
								</section>
							) : null
						)}
						{matching.length === 0 ? (
							<p className="p-8 text-center text-sm text-muted-foreground">No publishers match.</p>
						) : null}
					</ScrollArea>

					{selected ? (
						<ScrollArea className="hidden min-w-0 flex-1 md:block">
							<div className={cn(selected.art, 'h-40')} />
							<div className="mx-auto max-w-2xl px-6 pb-10">
								<PublisherAvatar
									publisher={selected}
									className="-mt-8 size-16 border-4 border-background"
								/>
								<div className="mt-3 flex flex-wrap items-start justify-between gap-3">
									<div>
										<h2 className="text-xl font-semibold">
											<PublisherAvatar publisher={selected} className="hidden" showName />
										</h2>
										<p className="text-sm text-muted-foreground">
											{selected.category} · {followerCount(selected)} · {selected.cadence}
										</p>
									</div>
									{publishers.isFollowing(selected) ? (
										<div className="flex gap-2">
											<Button
												variant="outline"
												size="sm"
												onClick={() => {
													publishers.setPublisherFilter(selected.slug);
													setScope('promotions');
												}}
											>
												<ListFilterIcon /> Show only in inbox
											</Button>
											<Button
												variant="outline"
												size="sm"
												onClick={() => publishers.unfollow(selected)}
											>
												Unfollow
											</Button>
										</div>
									) : (
										<Button size="sm" onClick={() => publishers.follow(selected)}>
											Follow
										</Button>
									)}
								</div>
								<p className="mt-4">{selected.description}</p>

								<section className="mt-6 rounded-lg border p-4 text-sm">
									<h3 className="flex items-center gap-2 font-medium">
										{publishers.isFollowing(selected)
											? 'You follow this publisher'
											: 'What following means'}
										{publishers.isFollowing(selected) ? (
											<Badge variant="secondary">Following</Badge>
										) : null}
									</h3>
									<p className="mt-1 text-muted-foreground">
										{publishers.isFollowing(selected) ? unfollowNote : followConsent(selected.name)}
									</p>
									{publishers.isFollowing(selected) ? null : (
										<p className="mt-2 text-muted-foreground">{unfollowNote}</p>
									)}
								</section>

								<h3 className="mt-8 text-sm font-medium">
									{selectedRecent.length ? 'Promotions you received' : 'No promotions received yet'}
								</h3>
								{selectedRecent.length ? (
									<div className="mt-2 overflow-hidden rounded-lg border">
										<ResultRows deliveries={selectedRecent} />
									</div>
								) : null}
							</div>
						</ScrollArea>
					) : null}
				</div>
			)}
		</InboxShell>
	);
}
