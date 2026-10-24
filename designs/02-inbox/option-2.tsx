'use client';

// 02 Inbox · Option 2: Two-line cards with folder tabs
//
// Mobbin references (researched through the Mobbin MCP):
// - Front — https://mobbin.com/screens/a25fd5f3-a74a-4abc-b5f5-11b38cb684fa
//   Taken: a narrow column of two-line message cards with tabs above it, leaving most of the
//   width to the open message.
// - Cloaked — https://mobbin.com/screens/081f50d8-6969-47f6-9483-e94a95c3d3ef
//   Taken: avatar-led cards grouped by day, sender and time on the first line, subject below.
import { BadgeCheckIcon, EllipsisIcon, SearchIcon, StarIcon } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { groupByDate } from '@/designs/mock/data';
import { InboxShell } from './parts/inbox-shell';
import { folders, isFolder, useInbox } from './parts/inbox-state';
import { Reader } from './parts/reader';

export default function TwoLineCards() {
	const inbox = useInbox();
	const groups = groupByDate(inbox.visible);
	const unread = inbox.count('unread');

	return (
		<InboxShell>
			<div className="flex min-h-0 flex-1">
				<div className="flex w-full shrink-0 flex-col border-e md:w-96">
					<div className="space-y-2 border-b p-3">
						<div className="relative">
							<SearchIcon className="absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
							<Input className="ps-8" placeholder="Search promotions" aria-label="Search inbox" />
						</div>
						<Tabs
							value={inbox.folder}
							onValueChange={(value) => isFolder(value) && inbox.setFolder(value)}
						>
							<TabsList className="w-full" aria-label="Folders">
								{folders.map((folder) => (
									<TabsTrigger key={folder.value} value={folder.value}>
										{folder.label}
										{folder.value === 'unread' && unread ? (
											<span className="text-muted-foreground">{unread}</span>
										) : null}
									</TabsTrigger>
								))}
							</TabsList>
						</Tabs>
					</div>

					<ScrollArea className="min-h-0 flex-1">
						{groups.length === 0 ? (
							<p className="p-8 text-center text-sm text-muted-foreground">Nothing here.</p>
						) : null}
						{groups.map((group) => (
							<section key={group.label}>
								<h2 className="px-4 pt-4 pb-1 text-xs font-medium text-muted-foreground">
									{group.label}
								</h2>
								<ul className="space-y-1 px-2">
									{group.items.map((delivery) => (
										<li key={delivery.id} className="group/card relative">
											<button
												type="button"
												className={cn(
													'flex w-full gap-3 rounded-lg p-2.5 text-start hover:bg-accent/60',
													delivery.id === inbox.openId && 'bg-accent'
												)}
												aria-current={delivery.id === inbox.openId ? 'true' : undefined}
												aria-label={`${delivery.publisher}: ${delivery.title}${delivery.unread ? ', unread' : ''}${delivery.favorite ? ', favorite' : ''}`}
												onClick={() => inbox.open(delivery.id)}
											>
												<Avatar className="mt-0.5 size-9">
													<AvatarFallback
														className={cn(delivery.art, 'text-xs font-semibold text-stone-900')}
													>
														{delivery.initials}
													</AvatarFallback>
												</Avatar>
												<span className="min-w-0 flex-1">
													<span className="flex items-center gap-1 text-xs text-muted-foreground">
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
																className="size-3.5 shrink-0 text-emerald-700 dark:text-emerald-400"
																aria-label="Verified"
															/>
														) : null}
														<span className="ms-auto shrink-0 pe-6">{delivery.date}</span>
													</span>
													<span
														className={cn(
															'mt-0.5 block truncate text-sm',
															delivery.unread && 'font-semibold'
														)}
													>
														{delivery.title}
													</span>
													<span className="flex items-center gap-2 text-sm text-muted-foreground">
														<span className="truncate">{delivery.preheader}</span>
														<span className="ms-auto flex shrink-0 items-center gap-1.5">
															{delivery.favorite ? (
																<>
																	<StarIcon className="size-3.5 fill-amber-500 text-amber-500" />
																	<span className="sr-only">Favorite.</span>
																</>
															) : null}
															{delivery.unread ? (
																<>
																	<span className="size-2 rounded-full bg-blue-600" />
																	<span className="sr-only">Unread.</span>
																</>
															) : null}
														</span>
													</span>
												</span>
											</button>
											<DropdownMenu>
												<DropdownMenuTrigger
													render={
														<Button
															variant="ghost"
															size="icon-sm"
															className="absolute end-1.5 top-1.5 size-6"
															aria-label={`Actions for ${delivery.title}`}
														/>
													}
												>
													<EllipsisIcon />
												</DropdownMenuTrigger>
												<DropdownMenuContent align="end" className="w-44">
													<DropdownMenuItem onClick={() => inbox.toggle(delivery.id, 'unread')}>
														Mark as {delivery.unread ? 'read' : 'unread'}
													</DropdownMenuItem>
													<DropdownMenuItem onClick={() => inbox.toggle(delivery.id, 'favorite')}>
														{delivery.favorite ? 'Remove favorite' : 'Add to favorites'}
													</DropdownMenuItem>
													<DropdownMenuItem onClick={() => inbox.toggle(delivery.id, 'archived')}>
														{delivery.archived ? 'Unarchive' : 'Archive'}
													</DropdownMenuItem>
													<DropdownMenuSeparator />
													<DropdownMenuItem>Hide</DropdownMenuItem>
													<DropdownMenuItem variant="destructive">Report</DropdownMenuItem>
												</DropdownMenuContent>
											</DropdownMenu>
										</li>
									))}
								</ul>
							</section>
						))}
					</ScrollArea>
				</div>
				<Reader inbox={inbox} closable={false} className="hidden min-w-0 flex-1 md:flex" />
			</div>
		</InboxShell>
	);
}
