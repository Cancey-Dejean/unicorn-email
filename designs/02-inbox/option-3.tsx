'use client';

// 02 Inbox · Option 3: Full-width table with bulk actions, message in a side sheet
//
// Mobbin references (researched through the Mobbin MCP):
// - Pipedrive — https://mobbin.com/screens/ef1079dc-0645-4bab-a9f4-eb26868e75b5
//   Taken: full-width mail table with a checkbox per row and a toolbar of bulk actions that
//   appears with a selected count.
// - Skiff — https://mobbin.com/screens/1c56a7f4-a30a-4398-9376-73f9b76cff43
//   Taken: avatar and verified mark beside the sender, unread dot before the subject, icon-only
//   bulk actions.
import {
	ArchiveIcon,
	BadgeCheckIcon,
	EyeOffIcon,
	MailOpenIcon,
	SearchIcon,
	StarIcon
} from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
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
import { useIsMobile } from '@/hooks/use-mobile';
import { cn } from '@/lib/utils';
import { readerHref } from '@/designs/03-reader/parts/links';
import { InboxShell } from './parts/inbox-shell';
import { folders, isFolder, useInbox, type Inbox } from './parts/inbox-state';
import { Reader } from './parts/reader';

export default function TableWithSheet() {
	const router = useRouter();
	// Start with two rows ticked so the bulk toolbar is visible.
	const inbox = useInbox({
		open: false,
		folder: useSearchParams().get('folder'),
		checked: [2, 4]
	});
	const isMobile = useIsMobile();

	// On phones a side sheet would cover the whole screen anyway, so a tap goes straight to the
	// full-screen reader. Wider screens open the sheet, with Expand leading to the same reader.
	function openDelivery(id: number) {
		if (isMobile) router.push(readerHref(id, inbox.folder));
		else inbox.open(id);
	}

	const allChecked =
		inbox.visible.length > 0 && inbox.visible.every((d) => inbox.checked.includes(d.id));

	function bulk(change: Parameters<Inbox['update']>[1]) {
		inbox.update(inbox.checked, change);
		inbox.setChecked([]);
	}

	return (
		<InboxShell
			actions={
				<div className="relative hidden sm:block">
					<SearchIcon className="absolute start-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
					<Input className="h-8 w-56 ps-7" placeholder="Search" aria-label="Search inbox" />
				</div>
			}
		>
			<div className="flex h-12 shrink-0 items-center gap-2 border-b px-4">
				{inbox.checked.length ? (
					<>
						<span className="text-sm font-medium whitespace-nowrap">
							{inbox.checked.length} selected
						</span>
						<Button variant="outline" size="sm" onClick={() => bulk({ unread: false })}>
							<MailOpenIcon />
							<span className="sr-only sm:not-sr-only">Mark read</span>
						</Button>
						<Button variant="outline" size="sm" onClick={() => bulk({ favorite: true })}>
							<StarIcon />
							<span className="sr-only sm:not-sr-only">Favorite</span>
						</Button>
						<Button variant="outline" size="sm" onClick={() => bulk({ archived: true })}>
							<ArchiveIcon />
							<span className="sr-only sm:not-sr-only">Archive</span>
						</Button>
						<Button variant="outline" size="sm">
							<EyeOffIcon />
							<span className="sr-only sm:not-sr-only">Hide</span>
						</Button>
						<Button
							variant="ghost"
							size="sm"
							className="ms-auto"
							onClick={() => inbox.setChecked([])}
						>
							Clear
						</Button>
					</>
				) : (
					<Tabs
						value={inbox.folder}
						onValueChange={(value) => isFolder(value) && inbox.setFolder(value)}
					>
						<TabsList aria-label="Folders">
							{folders.map((folder) => (
								<TabsTrigger key={folder.value} value={folder.value}>
									{folder.label}{' '}
									<span className="text-muted-foreground">{inbox.count(folder.value)}</span>
								</TabsTrigger>
							))}
						</TabsList>
					</Tabs>
				)}
			</div>

			<ScrollArea className="min-h-0 flex-1">
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead className="w-10 ps-4">
								<Checkbox
									checked={allChecked}
									onCheckedChange={(checked) =>
										inbox.setChecked(checked ? inbox.visible.map((d) => d.id) : [])
									}
									aria-label="Select all"
								/>
							</TableHead>
							<TableHead className="hidden w-56 md:table-cell">Publisher</TableHead>
							<TableHead>Promotion</TableHead>
							<TableHead className="w-10">
								<span className="sr-only">Favorite</span>
							</TableHead>
							<TableHead className="hidden w-28 pe-4 text-end md:table-cell">Received</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{inbox.visible.length === 0 ? (
							<TableRow>
								<TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
									Nothing here.
								</TableCell>
							</TableRow>
						) : null}
						{inbox.visible.map((delivery) => (
							<TableRow
								key={delivery.id}
								data-state={inbox.checked.includes(delivery.id) ? 'selected' : undefined}
								className="cursor-pointer"
								onClick={() => openDelivery(delivery.id)}
							>
								<TableCell className="ps-4" onClick={(event) => event.stopPropagation()}>
									<Checkbox
										checked={inbox.checked.includes(delivery.id)}
										onCheckedChange={() => inbox.toggleChecked(delivery.id)}
										aria-label={`Select ${delivery.title}`}
									/>
								</TableCell>
								<TableCell className="hidden md:table-cell">
									<span className="flex items-center gap-2">
										<Avatar className="size-6">
											<AvatarFallback
												className={cn(delivery.art, 'text-[10px] font-semibold text-stone-900')}
											>
												{delivery.initials}
											</AvatarFallback>
										</Avatar>
										<span className={cn('truncate', delivery.unread && 'font-semibold')}>
											{delivery.publisher}
										</span>
										{delivery.promotion.publisher.verified ? (
											<BadgeCheckIcon
												className="size-3.5 shrink-0 text-emerald-700 dark:text-emerald-400"
												aria-label="Verified"
											/>
										) : null}
									</span>
								</TableCell>
								<TableCell className="max-w-0">
									<button
										type="button"
										className="flex w-full items-center gap-2 text-start"
										onClick={(event) => {
											event.stopPropagation();
											openDelivery(delivery.id);
										}}
									>
										{delivery.unread ? (
											<>
												<span className="size-1.5 shrink-0 rounded-full bg-blue-600" />
												<span className="sr-only">Unread.</span>
											</>
										) : null}
										<span className="min-w-0 flex-1">
											{/* Below md the publisher and date move into this cell. */}
											<span className="flex items-center gap-1 text-xs text-muted-foreground md:hidden">
												<span
													className={cn(
														'truncate',
														delivery.unread && 'font-semibold text-foreground'
													)}
												>
													{delivery.publisher}
												</span>
												{delivery.promotion.publisher.verified ? (
													<BadgeCheckIcon
														className="size-3 shrink-0 text-emerald-700 dark:text-emerald-400"
														aria-hidden="true"
													/>
												) : null}
												<span className="ms-auto shrink-0">{delivery.date}</span>
											</span>
											<span className="block truncate">
												<span className={cn(delivery.unread && 'font-semibold')}>
													{delivery.title}
												</span>
												<span className="hidden text-muted-foreground md:inline">
													{' '}
													— {delivery.preheader}
												</span>
											</span>
											<span className="block truncate text-muted-foreground md:hidden">
												{delivery.preheader}
											</span>
										</span>
									</button>
								</TableCell>
								<TableCell onClick={(event) => event.stopPropagation()}>
									<Button
										variant="ghost"
										size="icon-sm"
										aria-label={delivery.favorite ? 'Remove from favorites' : 'Add to favorites'}
										aria-pressed={delivery.favorite}
										onClick={() => inbox.toggle(delivery.id, 'favorite')}
									>
										<StarIcon
											className={cn(
												delivery.favorite
													? 'fill-amber-500 text-amber-500'
													: 'text-muted-foreground/50'
											)}
										/>
									</Button>
								</TableCell>
								<TableCell className="hidden pe-4 text-end text-muted-foreground md:table-cell">
									{delivery.date}
								</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			</ScrollArea>

			<Sheet open={inbox.opened !== null} onOpenChange={(open) => !open && inbox.close()}>
				<SheetContent
					side="right"
					className="gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-2xl"
				>
					<SheetHeader className="sr-only">
						<SheetTitle>{inbox.opened?.title ?? 'Promotion'}</SheetTitle>
						<SheetDescription>From {inbox.opened?.publisher}</SheetDescription>
					</SheetHeader>
					<Reader inbox={inbox} closable={false} className="pt-8" />
				</SheetContent>
			</Sheet>
		</InboxShell>
	);
}
