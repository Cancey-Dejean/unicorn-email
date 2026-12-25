'use client';

// The inbox with no connection (issue 73, design 25 option 1). It reads this device's copy:
// rows as last seen, and the promotions opened online, which still open here, in place. The rest
// stay listed, greyed, as not on this device. Read, favorite and archive work and wait to sync.
//
// It never navigates: offline, the server can't render another route. A promotion opens in its
// own sheet, and the URL is put back to the inbox when it closes.
import { CloudOffIcon, CloudUploadIcon, StarIcon } from 'lucide-react';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { PromotionFrame } from '@/components/promotion-frame';
import { SiteHeader } from '@/components/site-header';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle
} from '@/components/ui/sheet';
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow
} from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { VerifiedMark } from '@/components/verified-mark';
import { formatReceived, frameTitle, viewFrom } from '@/lib/inbox';
import {
	countIn,
	isOfflineFolder,
	offlineFolders,
	rowsIn,
	type KeptPromotion,
	type KeptRow,
	type OfflineFolder
} from '@/lib/offline/logic';
import {
	changeOffline,
	emptySnapshot,
	promotion as keptPromotion,
	snapshot,
	subscribe,
	type Snapshot
} from '@/lib/offline/store';
import { cn } from '@/lib/utils';
import { PublisherAvatar } from '../publisher-avatar';
import { TestBadge } from '../test-badge';

/** This device's copy, read again after every change. */
function useKept() {
	const [kept, setKept] = useState<Snapshot | null>(null);
	useEffect(() => {
		let current = true;
		const read = () =>
			snapshot()
				.then((next) => current && setKept(next))
				.catch((error: unknown) => {
					console.error('Could not read the offline copy', error);
					if (current) setKept(emptySnapshot);
				});
		void read();
		const stop = subscribe(() => void read());
		return () => {
			current = false;
			stop();
		};
	}, []);
	return kept;
}

const change = (deliveryId: string, next: Parameters<typeof changeOffline>[1]) =>
	changeOffline(deliveryId, next).catch((error: unknown) =>
		console.error('Could not change the promotion offline', error)
	);

export function OfflineInbox() {
	const kept = useKept();
	const view = viewFrom(useSearchParams());
	const [folder, setFolder] = useState<OfflineFolder>(
		isOfflineFolder(view.folder) ? view.folder : 'inbox'
	);
	// A promotion that was open in the reading pane stays open, from this device's copy.
	const paneId = usePathname().match(/^\/inbox\/([^/]+)/)?.[1] ?? null;
	const [openId, setOpenId] = useState<string | null>(paneId);

	const rows = kept?.rows ?? [];
	const keptIds = new Set(kept?.kept ?? []);
	const waitingIds = new Set(kept?.waiting.map((w) => w.deliveryId) ?? []);
	const shown = rowsIn(rows, folder);
	const opened =
		openId && keptIds.has(openId) ? (rows.find((r) => r._id === openId) ?? null) : null;

	function open(row: KeptRow) {
		if (!keptIds.has(row._id)) return;
		setOpenId(row._id);
		if (!row.read) void change(row._id, { read: true });
	}

	function close() {
		setOpenId(null);
		// Back to the inbox's address, so it doesn't reopen the pane once the connection is back.
		if (paneId) window.history.replaceState(null, '', `/inbox${window.location.search}`);
	}

	return (
		<>
			<SiteHeader title="Inbox" />
			<nav aria-label="Folders" className="flex h-12 shrink-0 items-center border-b px-4">
				<Tabs value={folder} onValueChange={(value) => isOfflineFolder(value) && setFolder(value)}>
					<TabsList aria-label="Folders">
						{offlineFolders.map((f) => (
							<TabsTrigger key={f.value} value={f.value}>
								{f.label}{' '}
								<span className="text-muted-foreground tabular-nums">
									{kept ? countIn(rows, f.value) : ''}
								</span>
							</TabsTrigger>
						))}
					</TabsList>
				</Tabs>
			</nav>
			<output className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 border-b bg-muted/60 px-4 py-2.5 text-sm">
				<CloudOffIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
				<span className="min-w-0 flex-1">
					<span className="font-medium">You’re offline.</span>{' '}
					<span className="text-muted-foreground">
						Promotions you’ve opened are on this device and still open.
					</span>
				</span>
				{kept?.waiting.length ? (
					<span className="inline-flex items-center gap-1 text-muted-foreground">
						<CloudUploadIcon className="size-4" aria-hidden="true" />
						{kept.waiting.length} {kept.waiting.length === 1 ? 'change' : 'changes'} will sync when
						you’re back
					</span>
				) : null}
			</output>

			<ScrollArea className="min-h-0 flex-1">
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead className="hidden w-56 ps-4 md:table-cell">Publisher</TableHead>
							<TableHead className="ps-4 md:ps-2">Promotion</TableHead>
							<TableHead className="w-10">
								<span className="sr-only">Favorite</span>
							</TableHead>
							<TableHead className="hidden w-28 pe-4 text-end md:table-cell">Received</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{kept && shown.length === 0 ? (
							<TableRow className="hover:bg-transparent">
								<TableCell colSpan={4} className="h-24 text-center text-muted-foreground">
									{rows.length
										? 'Nothing in this folder on this device.'
										: 'Nothing on this device yet. Promotions you open while online are kept here.'}
								</TableCell>
							</TableRow>
						) : null}
						{shown.map((row) => (
							<OfflineRow
								key={row._id}
								row={row}
								here={keptIds.has(row._id)}
								waiting={waitingIds.has(row._id)}
								onOpen={() => open(row)}
							/>
						))}
					</TableBody>
				</Table>
			</ScrollArea>

			<OfflineReader row={opened} onClose={close} />
		</>
	);
}

function OfflineRow({
	row,
	here,
	waiting,
	onOpen
}: {
	row: KeptRow;
	here: boolean;
	waiting: boolean;
	onOpen: () => void;
}) {
	return (
		<TableRow className={cn('focus-within:bg-muted/60', !here && 'hover:bg-transparent')}>
			<TableCell className="hidden ps-4 md:table-cell">
				<span className="flex items-center gap-2">
					<PublisherAvatar name={row.publisherName} className="size-6" />
					<span
						className={cn(
							'truncate',
							!row.read && 'font-semibold',
							!here && 'text-muted-foreground'
						)}
					>
						{row.publisherName}
					</span>
					{row.publisherVerified ? <VerifiedMark /> : null}
				</span>
			</TableCell>
			<TableCell className="max-w-0 ps-4 md:ps-2">
				<button
					type="button"
					aria-disabled={here ? undefined : true}
					className={cn(
						'flex w-full items-center gap-2 rounded-sm text-start outline-none focus-visible:ring-2 focus-visible:ring-ring',
						!here && 'cursor-not-allowed'
					)}
					onClick={onOpen}
				>
					{!row.read ? (
						<>
							<span className="size-1.5 shrink-0 rounded-full bg-blue-600" aria-hidden="true" />
							<span className="sr-only">Unread.</span>
						</>
					) : null}
					<span className={cn('min-w-0 flex-1 truncate', !here && 'opacity-60')}>
						<span className="me-1 text-xs text-muted-foreground md:hidden">
							{row.publisherName} ·
						</span>
						{row.test ? <TestBadge className="me-1.5" /> : null}
						<span className={cn(!row.read && 'font-semibold')}>{row.title}</span>
						<span className="hidden text-muted-foreground lg:inline"> — {row.preheader}</span>
					</span>
					{waiting ? (
						<span className="inline-flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
							<CloudUploadIcon className="size-3.5" aria-hidden="true" />
							Waiting to sync
						</span>
					) : here ? null : (
						<span className="shrink-0 text-xs text-muted-foreground">Not on this device</span>
					)}
				</button>
			</TableCell>
			<TableCell>
				<Button
					variant="ghost"
					size="icon-sm"
					aria-label={row.favorite ? 'Remove from favorites' : 'Add to favorites'}
					aria-pressed={row.favorite}
					onClick={() => void change(row._id, { favorite: !row.favorite })}
				>
					<StarIcon
						className={cn(
							row.favorite ? 'fill-amber-500 text-amber-500' : 'text-muted-foreground/50'
						)}
					/>
				</Button>
			</TableCell>
			<TableCell className="hidden pe-4 text-end text-muted-foreground md:table-cell">
				{formatReceived(row.receivedAt)}
			</TableCell>
		</TableRow>
	);
}

/** A kept promotion in a sheet, as the reading pane shows it, from this device's copy. */
function OfflineReader({ row, onClose }: { row: KeptRow | null; onClose: () => void }) {
	const [loaded, setLoaded] = useState<KeptPromotion | null>(null);
	const id = row?._id ?? null;
	useEffect(() => {
		if (!id) return;
		let current = true;
		keptPromotion(id)
			.then((found) => current && setLoaded(found))
			.catch((error: unknown) => console.error('Could not open the kept promotion', error));
		return () => {
			current = false;
		};
	}, [id]);
	const shown = loaded && loaded.deliveryId === id ? loaded : null;

	return (
		<Sheet open={row !== null} onOpenChange={(open) => !open && onClose()}>
			<SheetContent
				side="right"
				className="gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-2xl"
			>
				<SheetHeader className="sr-only">
					<SheetTitle>{row?.title ?? 'Promotion'}</SheetTitle>
					<SheetDescription>From {row?.publisherName}, opened from this device</SheetDescription>
				</SheetHeader>
				{row ? (
					<section aria-label="Reading pane" className="flex h-full flex-col pt-14">
						<div className="flex items-center gap-1 border-b px-3 py-2">
							<Button
								variant="ghost"
								size="sm"
								aria-pressed={row.favorite}
								onClick={() => void change(row._id, { favorite: !row.favorite })}
							>
								<StarIcon className={cn(row.favorite && 'fill-amber-500 text-amber-500')} />
								{row.favorite ? 'Favorited' : 'Favorite'}
							</Button>
							<Button
								variant="ghost"
								size="sm"
								onClick={() => void change(row._id, { archived: !row.archived })}
							>
								{row.archived ? 'Unarchive' : 'Archive'}
							</Button>
							<Button
								variant="ghost"
								size="sm"
								onClick={() => {
									void change(row._id, { read: false });
									onClose();
								}}
							>
								Mark unread
							</Button>
						</div>
						<header className="border-b px-5 py-4">
							<h2 className="text-lg font-semibold">
								{row.test ? <TestBadge className="me-2" /> : null}
								{row.title}
							</h2>
							<div className="mt-2 flex items-center gap-2 text-sm">
								<PublisherAvatar name={row.publisherName} className="size-6" showName />
								{row.publisherVerified ? <VerifiedMark label /> : null}
								<span className="ms-auto text-xs text-muted-foreground">
									{formatReceived(row.receivedAt)}
								</span>
							</div>
						</header>
						<p className="border-b bg-muted px-5 py-2 text-xs text-muted-foreground">
							Offline: this is the copy on your device. Links open when you’re back online.
						</p>
						<div className="min-h-0 flex-1 bg-muted p-4">
							<div className="h-full overflow-hidden rounded-lg border shadow-xs">
								{shown ? (
									<PromotionFrame
										key={shown.deliveryId}
										promotion={shown}
										title={frameTitle(row)}
										src={null}
									/>
								) : (
									<div className="size-full bg-white" />
								)}
							</div>
						</div>
					</section>
				) : null}
			</SheetContent>
		</Sheet>
	);
}
