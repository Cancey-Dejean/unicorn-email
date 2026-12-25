// Empty, loading and error states from the chosen design (05): a centred icon, a title, one
// line of help and one action. The empty inbox, which every new subscriber sees first, also
// suggests publishers to follow (`EmptyInbox`).
import {
	BanIcon,
	CircleAlertIcon,
	InboxIcon,
	MailCheckIcon,
	SearchXIcon,
	StarIcon,
	Trash2Icon,
	type LucideIcon
} from 'lucide-react';
import {
	Empty,
	EmptyContent,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle
} from '@/components/ui/empty';
import { Skeleton } from '@/components/ui/skeleton';
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow
} from '@/components/ui/table';
import type { Folder } from '@/lib/inbox';
import { cn } from '@/lib/utils';

export type StateWords = { icon: LucideIcon; title: string; description: string };

/** What an empty folder says. The Inbox itself uses `EmptyInbox`. */
export const emptyFolder: Record<Exclude<Folder, 'inbox'>, StateWords> = {
	unread: { icon: MailCheckIcon, title: 'You’re all caught up', description: 'Nothing unread.' },
	favorites: {
		icon: StarIcon,
		title: 'No favorites yet',
		description: 'Star a promotion to keep it here, even after you archive it.'
	},
	archive: {
		icon: InboxIcon,
		title: 'Nothing archived',
		description: 'Archived promotions are kept here.'
	},
	deleted: {
		icon: Trash2Icon,
		title: 'Nothing deleted',
		description:
			'Promotions you delete are kept here until you restore them or delete them permanently.'
	}
};

export const emptyInbox: StateWords = {
	icon: InboxIcon,
	title: 'Your inbox is empty',
	description: 'Promotions from publishers you follow arrive here. Follow a few to get started.'
};

/** The same, for someone who already follows a publisher. */
export const caughtUpInbox: StateWords = {
	...emptyInbox,
	description: 'You’re all caught up. New promotions from publishers you follow arrive here.'
};

export const noResults = (q: string): StateWords => ({
	icon: SearchXIcon,
	title: q ? `No promotions match “${q}”` : 'No promotions match these filters',
	description: 'Check the spelling, or clear the search and filters to see everything.'
});

export const inboxError: StateWords = {
	icon: CircleAlertIcon,
	title: 'We couldn’t load your inbox',
	description: 'The problem is on our side, and your promotions are safe. Try again in a moment.'
};

export const readerError: StateWords = {
	icon: CircleAlertIcon,
	title: 'This promotion didn’t load',
	description: 'It is still in your inbox. Try again, or go back and open it later.'
};

/** Someone else's delivery, or a link that was never right all read the same. */
export const readerUnavailable: StateWords = {
	icon: BanIcon,
	title: 'This promotion is no longer available',
	description: 'It may have been removed, or the link is wrong.'
};

/** A promotion an admin took down. Neutral, as it is true of every reason for one. */
export const readerRemoved: StateWords = {
	icon: BanIcon,
	title: 'This promotion is no longer available',
	description: 'It was removed by Unicorn Email’s admins. You don’t need to do anything.'
};

/** A state's icon, title and help, with its actions below. Errors are announced. */
export function StateMessage({
	words,
	error = false,
	className,
	contentClassName,
	children
}: {
	words: StateWords;
	error?: boolean;
	className?: string;
	contentClassName?: string;
	children?: React.ReactNode;
}) {
	const Icon = words.icon;
	return (
		<Empty className={cn('h-full', className)} role={error ? 'alert' : undefined}>
			<EmptyHeader>
				<EmptyMedia variant="icon">
					<Icon />
				</EmptyMedia>
				<EmptyTitle>{words.title}</EmptyTitle>
				<EmptyDescription>{words.description}</EmptyDescription>
			</EmptyHeader>
			{children ? <EmptyContent className={contentClassName}>{children}</EmptyContent> : null}
		</Empty>
	);
}

const widths = ['w-2/3', 'w-1/2', 'w-3/4', 'w-2/5', 'w-3/5'];

/** Loading placeholder shaped like the inbox table. */
export function SkeletonTable({ rows = 8 }: { rows?: number }) {
	return (
		<div aria-busy="true">
			<output className="sr-only">Loading your inbox…</output>
			<Table aria-hidden="true">
				<TableHeader>
					<TableRow>
						<TableHead className="w-10 ps-4">
							<Skeleton className="size-4" />
						</TableHead>
						<TableHead className="hidden w-56 md:table-cell">Publisher</TableHead>
						<TableHead>Promotion</TableHead>
						<TableHead className="hidden w-28 pe-4 text-end md:table-cell">Received</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{Array.from({ length: rows }, (_, index) => (
						<TableRow key={index} className="hover:bg-transparent">
							<TableCell className="ps-4">
								<Skeleton className="size-4" />
							</TableCell>
							<TableCell className="hidden md:table-cell">
								<span className="flex items-center gap-2">
									<Skeleton className="size-6 rounded-full" />
									<Skeleton className="h-4 w-28" />
								</span>
							</TableCell>
							<TableCell>
								<Skeleton className={cn('h-4', widths[index % widths.length])} />
							</TableCell>
							<TableCell className="hidden pe-4 md:table-cell">
								<Skeleton className="ms-auto h-4 w-14" />
							</TableCell>
						</TableRow>
					))}
				</TableBody>
			</Table>
		</div>
	);
}

/** Loading placeholder shaped like a promotion. */
export function ReaderSkeleton() {
	return (
		<>
			<div className="h-full overflow-hidden" aria-hidden="true">
				<Skeleton className="h-72 w-full rounded-none" />
				<div className="grid gap-4 p-8 sm:grid-cols-3">
					{[0, 1, 2].map((index) => (
						<div key={index} className="space-y-3">
							<Skeleton className="aspect-square w-full rounded-xl" />
							<Skeleton className="h-4 w-2/3" />
							<Skeleton className="h-4 w-1/3" />
						</div>
					))}
				</div>
			</div>
			<output className="sr-only">Loading promotion…</output>
		</>
	);
}
