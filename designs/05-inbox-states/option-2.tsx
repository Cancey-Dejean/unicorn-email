'use client';

// 05 Empty, loading and error states · Option 2: Suggest the next step
//
// Mobbin references (researched through the Mobbin MCP):
// - GoFundMe — https://mobbin.com/screens/90bfbd85-1a4a-44a4-99f3-c3b32ea814d0
//   Taken: the empty state is followed straight away by a "Suggested for you" list with Follow
//   buttons, so the fix is on the same screen.
// - Curater — https://mobbin.com/screens/c35ff1b5-2d0c-4504-ae84-1f954dbae662
//   Taken: icon, title and explanation above the suggestions.
// - PayPal — https://mobbin.com/screens/71044211-2f4a-4b72-a66f-867a5ea94b35
//   Taken: errors say it happens sometimes and include a reference to quote to support.
import { StarIcon, XIcon } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
	Empty,
	EmptyContent,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle
} from '@/components/ui/empty';
import { Spinner } from '@/components/ui/spinner';
import { InboxShell } from '@/designs/02-inbox/parts/inbox-shell';
import { PublisherAvatar } from '@/designs/04-search-subscriptions/parts/publisher-avatar';
import { followerCount } from '@/designs/04-search-subscriptions/parts/publishers-state';
import { suggestedPublishers } from '@/designs/mock/data';
import { ReaderChrome } from './parts/reader-chrome';
import { ReaderSkeleton } from './parts/reader-skeleton';
import { SkeletonTable } from './parts/skeleton-table';
import { StatePicker } from './parts/state-picker';
import { folderVariants, type InboxStateInfo } from './parts/states';
import { useStateKey } from './parts/use-state-key';

function NextStep({ current }: { current: InboxStateInfo }) {
	if (current.key === 'inbox-empty') {
		return (
			<>
				{/* The way out of an empty inbox is on the same screen. */}
				<div className="w-full text-start">
					<h3 className="text-sm font-medium">Suggested for you</h3>
					<ul className="mt-2 divide-y rounded-lg border">
						{suggestedPublishers.slice(0, 4).map((publisher) => (
							<li key={publisher.slug} className="flex items-center gap-3 p-3 text-sm">
								<PublisherAvatar publisher={publisher} className="size-9" />
								<div className="min-w-0 flex-1">
									<PublisherAvatar publisher={publisher} className="hidden" showName />
									<p className="truncate text-muted-foreground">
										{publisher.category} · {followerCount(publisher)}
									</p>
								</div>
								<Button variant="outline" size="sm">
									Follow
								</Button>
							</li>
						))}
					</ul>
				</div>
				<Button variant="link">See all publishers in Discover</Button>
			</>
		);
	}
	if (current.key === 'folder-empty') {
		return (
			<>
				{/* Shows where the action lives instead of only naming it. */}
				<div className="flex w-full items-center gap-3 rounded-lg border border-dashed p-3 text-start text-sm">
					<StarIcon className="size-4 shrink-0 fill-amber-500 text-amber-500" />
					<span className="text-muted-foreground">
						Use the star at the end of any row, or Favorite when a promotion is open.
					</span>
				</div>
				<Button variant="outline">{current.action}</Button>
				<p className="text-xs text-muted-foreground">
					Other folders: {folderVariants.map((v) => `${v.folder} — “${v.title}”`).join(' · ')}
				</p>
			</>
		);
	}
	if (current.key === 'no-results') {
		return (
			<>
				{/* Each thing narrowing the search can be removed on its own. */}
				<div className="flex flex-wrap justify-center gap-2">
					<Button variant="outline" size="sm">
						Search for “oak table” instead
					</Button>
					<Badge variant="secondary" className="h-8 gap-1">
						From: Kiln Ceramics <XIcon className="size-3" />
					</Badge>
					<Badge variant="secondary" className="h-8 gap-1">
						Unread <XIcon className="size-3" />
					</Badge>
				</div>
				<Button>{current.action}</Button>
			</>
		);
	}
	return (
		<>
			<div className="flex flex-wrap justify-center gap-2">
				<Button>{current.action}</Button>
				{current.secondary ? <Button variant="outline">{current.secondary}</Button> : null}
			</div>
			{current.key === 'reader-unavailable' ? (
				<p className="text-xs text-muted-foreground">
					Removed on Oct 9. Other promotions from this publisher are not affected.
				</p>
			) : (
				<Alert className="text-start">
					<AlertTitle>This happens sometimes</AlertTitle>
					<AlertDescription>
						If it keeps happening, tell support and quote reference{' '}
						<code className="font-mono">EM-7F3A-20261010</code>.
					</AlertDescription>
				</Alert>
			)}
		</>
	);
}

function LoadingLabel({ children }: { children: React.ReactNode }) {
	return (
		<output className="flex items-center gap-2 border-b px-4 py-2 text-sm text-muted-foreground">
			<Spinner />
			{children}
		</output>
	);
}

export default function SuggestNextStep() {
	const { key, setKey, current } = useStateKey();
	const Icon = current.icon;
	const picker = <StatePicker value={key} onChange={setKey} />;

	const message = (
		<Empty className="mx-auto max-w-xl">
			<EmptyHeader>
				<EmptyMedia variant="icon">{Icon ? <Icon /> : null}</EmptyMedia>
				<EmptyTitle>{current.title}</EmptyTitle>
				<EmptyDescription>{current.description}</EmptyDescription>
			</EmptyHeader>
			<EmptyContent className="max-w-none">
				<NextStep current={current} />
			</EmptyContent>
		</Empty>
	);

	return current.area === 'inbox' ? (
		<InboxShell actions={picker}>
			<div className="min-h-0 flex-1 overflow-y-auto">
				{current.kind === 'loading' ? (
					<>
						<LoadingLabel>Fetching your promotions…</LoadingLabel>
						<SkeletonTable />
					</>
				) : (
					<div role={current.kind === 'error' ? 'alert' : undefined}>{message}</div>
				)}
			</div>
		</InboxShell>
	) : (
		<ReaderChrome loading={current.kind === 'loading'} controls={picker}>
			{current.kind === 'loading' ? (
				<>
					<LoadingLabel>Opening “The Autumn Table”…</LoadingLabel>
					<ReaderSkeleton />
				</>
			) : (
				<div className="h-full overflow-y-auto" role="alert">
					{message}
				</div>
			)}
		</ReaderChrome>
	);
}
