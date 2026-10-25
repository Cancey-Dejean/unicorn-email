'use client';

// Discover from the chosen design (04): approved publishers the subscriber doesn't follow, as a
// grid of cards with category chips above. Follow opens the consent dialog; a followed publisher
// leaves the grid.
import { useQuery } from 'convex/react';
import { useState } from 'react';
import { FollowDialog, type Confirming } from '@/components/inbox/follow-dialog';
import { PublisherAvatar } from '@/components/inbox/publisher-avatar';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { api } from '@/convex/_generated/api';

const all = 'All';

export function DiscoverGrid() {
	const discover = useQuery(api.subscriptions.discover);
	const [category, setCategory] = useState(all);
	const [confirming, setConfirming] = useState<Confirming | null>(null);

	const shown =
		discover?.publishers.filter((p) => category === all || p.category === category) ?? [];

	return (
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
					{[all, ...(discover?.categories ?? [])].map((option) => (
						<ToggleGroupItem key={option} value={option}>
							{option}
						</ToggleGroupItem>
					))}
				</ToggleGroup>
				<ul className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
					{discover === undefined ? (
						[0, 1, 2].map((index) => (
							<li key={index} aria-hidden="true">
								<Skeleton className="h-48 w-full rounded-xl" />
							</li>
						))
					) : shown.length === 0 ? (
						<li className="col-span-full p-10 text-center text-sm text-muted-foreground">
							{category === all
								? 'You follow every publisher on Email Mark.'
								: 'You follow every publisher in this category.'}
						</li>
					) : (
						shown.map((publisher) => (
							<li key={publisher._id}>
								<Card className="h-full">
									<CardHeader>
										<PublisherAvatar name={publisher.name} className="size-12" />
										<CardTitle className="mt-2">{publisher.name}</CardTitle>
										<CardDescription>{publisher.description}</CardDescription>
									</CardHeader>
									<CardFooter className="mt-auto justify-between gap-2">
										<span className="text-xs text-muted-foreground">
											{[publisher.category, publisher.cadence].filter(Boolean).join(' · ')}
										</span>
										<Button
											size="sm"
											aria-label={`Follow ${publisher.name}`}
											onClick={() => setConfirming({ publisher, action: 'follow' })}
										>
											Follow
										</Button>
									</CardFooter>
								</Card>
							</li>
						))
					)}
				</ul>
			</div>
			<FollowDialog confirming={confirming} source="discover" onClose={() => setConfirming(null)} />
		</div>
	);
}
