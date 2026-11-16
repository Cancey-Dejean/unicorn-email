'use client';

// The inbox table as built (design 02, option 3), with each promotion's labels after its title
// and Muted beside a muted publisher. J and K move focus between rows' titles, so the focused
// row is the one shortcuts act on when nothing is selected.
import { BadgeCheckIcon, StarIcon, VolumeXIcon } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow
} from '@/components/ui/table';
import { cn } from '@/lib/utils';
import type { Label, OrganizedInbox } from './org-state';

export function LabelChip({ label }: { label: Label }) {
	return (
		<span className="inline-flex shrink-0 items-center gap-1 rounded-full border px-1.5 py-px text-[11px] text-muted-foreground">
			<span className={cn('size-1.5 rounded-full', label.color)} aria-hidden="true" />
			{label.name}
		</span>
	);
}

/** The delivery whose row has focus, if any. */
export function focusedRow(): number | null {
	if (typeof document === 'undefined') return null;
	const row = document.activeElement?.closest<HTMLElement>('[data-row]');
	return row ? Number(row.dataset.row) : null;
}

/** Moves focus to the next or previous row (the first one if none has it). */
export function moveFocus(step: 1 | -1) {
	const buttons = [...document.querySelectorAll<HTMLElement>('[data-open]')];
	const at = buttons.findIndex((b) => b === document.activeElement);
	const next = at === -1 ? 0 : Math.min(Math.max(at + step, 0), buttons.length - 1);
	buttons[next]?.focus();
}

export function OrgTable({
	org,
	empty = 'Nothing here.',
	rowEnd,
	rows = org.rows
}: {
	org: OrganizedInbox;
	/** What to list, if not everything where the inbox is. */
	rows?: OrganizedInbox['rows'];
	empty?: React.ReactNode;
	/** Something more at the end of each row, such as a menu. */
	rowEnd?: (id: number) => React.ReactNode;
}) {
	const { inbox } = org;
	const allChecked = rows.length > 0 && rows.every((d) => inbox.checked.includes(d.id));
	return (
		<ScrollArea className="min-h-0 flex-1">
			<Table>
				<TableHeader>
					<TableRow>
						<TableHead className="w-10 ps-4">
							<Checkbox
								checked={allChecked}
								onCheckedChange={(checked) =>
									inbox.setChecked(checked ? rows.map((d) => d.id) : [])
								}
								aria-label="Select all"
							/>
						</TableHead>
						<TableHead className="hidden w-56 md:table-cell">Publisher</TableHead>
						<TableHead>Promotion</TableHead>
						<TableHead className="w-10">
							<span className="sr-only">Favorite</span>
						</TableHead>
						<TableHead className="hidden w-24 text-end md:table-cell">Received</TableHead>
						{rowEnd ? (
							<TableHead className="w-10 pe-4">
								<span className="sr-only">More</span>
							</TableHead>
						) : null}
					</TableRow>
				</TableHeader>
				<TableBody>
					{rows.length === 0 ? (
						<TableRow>
							<TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
								{empty}
							</TableCell>
						</TableRow>
					) : null}
					{rows.map((delivery) => {
						const muted = org.muted.includes(delivery.publisher);
						const labels = org.labelsOf(delivery.id);
						return (
							<TableRow
								key={delivery.id}
								data-row={delivery.id}
								data-state={inbox.checked.includes(delivery.id) ? 'selected' : undefined}
								className="focus-within:bg-muted/60"
							>
								<TableCell className="ps-4">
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
										{muted ? (
											<span className="inline-flex shrink-0 items-center gap-0.5 text-xs text-muted-foreground">
												<VolumeXIcon className="size-3" aria-hidden="true" />
												Muted
											</span>
										) : null}
									</span>
								</TableCell>
								<TableCell className="max-w-0">
									<button
										type="button"
										data-open
										className="flex w-full items-center gap-2 rounded-sm text-start outline-none focus-visible:ring-2 focus-visible:ring-ring"
										onClick={() => inbox.open(delivery.id)}
									>
										{delivery.unread ? (
											<>
												<span className="size-1.5 shrink-0 rounded-full bg-blue-600" />
												<span className="sr-only">Unread.</span>
											</>
										) : null}
										<span className="min-w-0 flex-1 truncate">
											<span className="me-1 text-xs text-muted-foreground md:hidden">
												{delivery.publisher} ·
											</span>
											<span className={cn(delivery.unread && 'font-semibold')}>
												{delivery.title}
											</span>
											<span className="hidden text-muted-foreground lg:inline">
												{' '}
												— {delivery.preheader}
											</span>
										</span>
										{labels.length ? (
											<span className="flex gap-1">
												<span className="sr-only">Labels:</span>
												{labels.map((label) => (
													<LabelChip key={label.id} label={label} />
												))}
											</span>
										) : null}
									</button>
								</TableCell>
								<TableCell>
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
								<TableCell className="hidden text-end text-muted-foreground md:table-cell">
									{delivery.date}
								</TableCell>
								{rowEnd ? <TableCell className="pe-4">{rowEnd(delivery.id)}</TableCell> : null}
							</TableRow>
						);
					})}
				</TableBody>
			</Table>
		</ScrollArea>
	);
}
