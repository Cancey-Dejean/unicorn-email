'use client';

// 05 Empty, loading and error states · CHOSEN: option 1, with option 2's empty inbox
//
// Mobbin references (researched through the Mobbin MCP):
// - Instagram — https://mobbin.com/screens/a0e4ba1d-595a-4943-81d4-0e857fb4fa6e
//   Taken: a centred icon, a short title, one line of help and a single button.
// - Skiff — https://mobbin.com/screens/f7e56d77-8f37-4741-8f7b-9fa1b2c0ddf4
//   Taken: errors use the same centred layout, with a primary action and a quieter second one.
// - GoFundMe — https://mobbin.com/screens/90bfbd85-1a4a-44a4-99f3-c3b32ea814d0
//   Taken: for the empty inbox only, a "Suggested for you" list with Follow buttons under the
//   message, so a new subscriber can fix it on the same screen.
//
// Follow goes through the same confirmation dialog as Discover (04), so consent is always stated.
import { Button } from '@/components/ui/button';
import {
	Empty,
	EmptyContent,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle
} from '@/components/ui/empty';
import { InboxShell } from '@/designs/02-inbox/parts/inbox-shell';
import { ConfirmDialog } from '@/designs/04-search-subscriptions/parts/confirm-dialog';
import { PublisherAvatar } from '@/designs/04-search-subscriptions/parts/publisher-avatar';
import {
	followerCount,
	usePublishers
} from '@/designs/04-search-subscriptions/parts/publishers-state';
import { ReaderChrome } from './parts/reader-chrome';
import { ReaderSkeleton } from './parts/reader-skeleton';
import { SkeletonTable } from './parts/skeleton-table';
import { StatePicker } from './parts/state-picker';
import { useStateKey } from './parts/use-state-key';

export default function ChosenStates() {
	const { key, setKey, current } = useStateKey();
	const publishers = usePublishers();
	const suggestions = publishers.suggested.slice(0, 4);
	const Icon = current.icon;
	const picker = <StatePicker value={key} onChange={setKey} />;

	const message = (
		<Empty
			className={current.key === 'inbox-empty' ? 'mx-auto max-w-xl' : 'h-full'}
			role={current.kind === 'error' ? 'alert' : undefined}
		>
			<EmptyHeader>
				<EmptyMedia variant="icon">{Icon ? <Icon /> : null}</EmptyMedia>
				<EmptyTitle>{current.title}</EmptyTitle>
				<EmptyDescription>{current.description}</EmptyDescription>
			</EmptyHeader>
			{current.key === 'inbox-empty' ? (
				<EmptyContent className="max-w-none">
					{suggestions.length ? (
						<div className="w-full text-start">
							<h3 className="text-sm font-medium">Suggested for you</h3>
							<ul className="mt-2 divide-y rounded-lg border">
								{suggestions.map((publisher) => (
									<li key={publisher.slug} className="flex items-center gap-3 p-3 text-sm">
										<PublisherAvatar publisher={publisher} className="size-9" />
										<div className="min-w-0 flex-1">
											<PublisherAvatar publisher={publisher} className="hidden" showName />
											<p className="truncate text-muted-foreground">
												{publisher.category} · {followerCount(publisher)}
											</p>
										</div>
										<Button
											variant="outline"
											size="sm"
											aria-label={`Follow ${publisher.name}`}
											onClick={() => publishers.setConfirming({ publisher, action: 'follow' })}
										>
											Follow
										</Button>
									</li>
								))}
							</ul>
						</div>
					) : null}
					<Button variant="link">See all publishers in Discover</Button>
				</EmptyContent>
			) : (
				<EmptyContent>
					<Button>{current.action}</Button>
					{current.secondary ? <Button variant="link">{current.secondary}</Button> : null}
				</EmptyContent>
			)}
		</Empty>
	);

	return (
		<>
			{current.area === 'inbox' ? (
				<InboxShell actions={picker}>
					<div className="min-h-0 flex-1 overflow-y-auto">
						{current.kind === 'loading' ? <SkeletonTable /> : message}
					</div>
				</InboxShell>
			) : (
				<ReaderChrome loading={current.kind === 'loading'} controls={picker}>
					{current.kind === 'loading' ? <ReaderSkeleton /> : message}
				</ReaderChrome>
			)}
			<ConfirmDialog publishers={publishers} />
		</>
	);
}
