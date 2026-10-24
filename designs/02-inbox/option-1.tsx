'use client';

// 02 Inbox · Option 1: Compact rows with hover actions
//
// Mobbin references (researched through the Mobbin MCP):
// - Superhuman Mail — https://mobbin.com/screens/8df679bd-12c9-4357-ae31-9782d80ac83f
//   Taken: one-line rows grouped by date; quick actions replace the date on the hovered row.
// - Proton — https://mobbin.com/screens/a6838f9e-79d2-427c-bb4a-35e7e932d55c
//   Taken: star toggle at the start of every row; All / Unread style filter chips above the list.
import {
	ArchiveIcon,
	ChevronDownIcon,
	EyeOffIcon,
	MailIcon,
	MailOpenIcon,
	SearchIcon,
	StarIcon
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { cn } from '@/lib/utils';
import { groupByDate } from '@/designs/mock/data';
import { InboxShell } from './parts/inbox-shell';
import { isFolder, useInbox, type Folder } from './parts/inbox-state';
import { Reader } from './parts/reader';

const filters: { value: Folder; label: string }[] = [
	{ value: 'inbox', label: 'All' },
	{ value: 'unread', label: 'Unread' },
	{ value: 'favorites', label: 'Favorites' }
];

export default function CompactRows() {
	const inbox = useInbox();
	const groups = groupByDate(inbox.visible);

	return (
		<InboxShell
			actions={
				<>
					<div className="relative hidden sm:block">
						<SearchIcon className="absolute start-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
						<Input className="h-8 w-44 ps-7" placeholder="Search" aria-label="Search inbox" />
					</div>
					<Button variant="outline" size="sm">
						All publishers <ChevronDownIcon />
					</Button>
				</>
			}
		>
			<ResizablePanelGroup orientation="horizontal" className="min-h-0 flex-1">
				<ResizablePanel defaultSize="50" minSize="30">
					<div className="flex h-full flex-col">
						<div className="border-b px-4 py-2">
							<ToggleGroup
								size="sm"
								variant="outline"
								spacing={0}
								value={[inbox.folder]}
								onValueChange={(value) => isFolder(value[0]) && inbox.setFolder(value[0])}
								aria-label="Filter messages"
							>
								{filters.map((filter) => (
									<ToggleGroupItem key={filter.value} value={filter.value}>
										{filter.label}
										<span className="text-muted-foreground">{inbox.count(filter.value)}</span>
									</ToggleGroupItem>
								))}
							</ToggleGroup>
						</div>
						<ScrollArea className="min-h-0 flex-1">
							{groups.length === 0 ? (
								<p className="p-8 text-center text-sm text-muted-foreground">Nothing here.</p>
							) : null}
							{groups.map((group) => (
								<section key={group.label}>
									<h2 className="px-4 pt-5 pb-1.5 text-xs font-medium text-muted-foreground">
										{group.label}
									</h2>
									<ul>
										{group.items.map((delivery) => (
											<li
												key={delivery.id}
												className={cn(
													'group/row relative flex items-center text-sm hover:bg-accent/60',
													delivery.id === inbox.openId && 'bg-accent'
												)}
											>
												<span
													className={cn(
														'ms-3 size-1.5 shrink-0 rounded-full',
														delivery.unread && 'bg-blue-600'
													)}
												/>
												<Button
													variant="ghost"
													size="icon-sm"
													className="ms-1 shrink-0"
													aria-label={
														delivery.favorite ? 'Remove from favorites' : 'Add to favorites'
													}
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
												<button
													type="button"
													className="flex min-w-0 flex-1 items-center gap-3 py-2 ps-1 pe-4 text-start"
													aria-current={delivery.id === inbox.openId ? 'true' : undefined}
													onClick={() => inbox.open(delivery.id)}
												>
													{delivery.unread ? <span className="sr-only">Unread.</span> : null}
													<span
														className={cn(
															'w-36 shrink-0 truncate',
															delivery.unread ? 'font-semibold' : 'text-muted-foreground'
														)}
													>
														{delivery.publisher}
													</span>
													<span className="min-w-0 flex-1 truncate">
														<span className={cn(delivery.unread && 'font-semibold')}>
															{delivery.title}
														</span>{' '}
														<span className="text-muted-foreground">{delivery.preheader}</span>
													</span>
													<span className="w-16 shrink-0 text-end text-xs text-muted-foreground group-focus-within/row:invisible group-hover/row:invisible">
														{delivery.date}
													</span>
												</button>
												{/* Quick actions take the place of the date on hover or keyboard focus. */}
												<div className="absolute inset-y-0 end-2 hidden items-center group-focus-within/row:flex group-hover/row:flex">
													<Button
														variant="ghost"
														size="icon-sm"
														aria-label={delivery.unread ? 'Mark as read' : 'Mark as unread'}
														onClick={() => inbox.toggle(delivery.id, 'unread')}
													>
														{delivery.unread ? <MailOpenIcon /> : <MailIcon />}
													</Button>
													<Button
														variant="ghost"
														size="icon-sm"
														aria-label="Archive"
														onClick={() => inbox.toggle(delivery.id, 'archived')}
													>
														<ArchiveIcon />
													</Button>
													<Button variant="ghost" size="icon-sm" aria-label="Hide">
														<EyeOffIcon />
													</Button>
												</div>
											</li>
										))}
									</ul>
								</section>
							))}
						</ScrollArea>
					</div>
				</ResizablePanel>
				<ResizableHandle aria-label="Resize panels" />
				<ResizablePanel defaultSize="50" minSize="30">
					<Reader inbox={inbox} />
				</ResizablePanel>
			</ResizablePanelGroup>
		</InboxShell>
	);
}
