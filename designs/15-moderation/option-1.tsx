'use client';

// 15 Moderation · Option 1: Tabs over one table
//
// The queue as a table, one row per item, with tabs for why it's here and a count on each.
// Approve and Reject sit at the end of every row; a row opens the promotion in a side sheet, as
// subscribers will see it, with the same two decisions.
//
// Mobbin references (researched through the Mobbin MCP):
// - Circle — https://mobbin.com/screens/6c0687e1-5bf7-47b8-8e01-1d7a57f99b89
//   Taken: a Moderation page with tabs and counts, and a plain table of flagged content.
// - Google Workspace — https://mobbin.com/screens/a3f540cf-f18d-457f-86c4-05c256f43c27
//   Taken: one line saying what the queue holds and that held messages reach no one until acted on.
// - Deel — https://mobbin.com/screens/b6d82ee0-8694-4f55-a1d5-9f0964c8b13c
//   Taken: "Action required" rows ending in an approve and a deny control.
import { CheckIcon, XIcon } from 'lucide-react';
import { useState } from 'react';
import { PromotionFrame } from '@/components/promotion-frame';
import { Button } from '@/components/ui/button';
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
import { frameTitle } from '@/designs/mock/data';
import { AdminShell } from '@/designs/09-admin/parts/admin-shell';
import { EmptyQueue } from './parts/empty-queue';
import { ItemActions, sendLine } from './parts/item-actions';
import { KindBadge } from './parts/kind-badge';
import { kindInfo, useQueue, type QueueKind } from './parts/queue';
import { RejectDialog } from './parts/reject-dialog';

const tabs: Array<{ value: 'all' | QueueKind; label: string }> = [
	{ value: 'all', label: 'All' },
	{ value: 'held', label: kindInfo.held.plural },
	{ value: 'reported', label: kindInfo.reported.plural },
	{ value: 'flagged', label: kindInfo.flagged.plural }
];

export default function TabsOverOneTable() {
	const queue = useQueue();
	const [tab, setTab] = useState<'all' | QueueKind>('all');
	const [openId, setOpenId] = useState<string | null>(null);
	const items = queue.open.filter((item) => tab === 'all' || item.kind === tab);
	const opened = queue.open.find((item) => item.id === openId) ?? null;

	return (
		<AdminShell title="Moderation">
			<div className="mx-auto flex max-w-5xl flex-col gap-4 p-4 md:p-6">
				<p className="text-sm text-muted-foreground">
					Sends from publishers who aren’t verified wait here and reach no one until you approve
					them. Reported and flagged promotions are already in inboxes.
				</p>
				<Tabs value={tab} onValueChange={(value) => setTab(value as typeof tab)}>
					<TabsList className="max-w-full overflow-x-auto">
						{tabs.map((t) => (
							<TabsTrigger key={t.value} value={t.value}>
								{t.label}
								<span className="text-muted-foreground tabular-nums">
									{queue.count(t.value === 'all' ? undefined : t.value)}
								</span>
							</TabsTrigger>
						))}
					</TabsList>
				</Tabs>
				{items.length === 0 ? (
					<EmptyQueue what={tab === 'all' ? 'the queue' : `“${kindInfo[tab].plural}”`} />
				) : (
					<div className="overflow-hidden rounded-lg border">
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Promotion</TableHead>
									<TableHead className="max-md:hidden">Why it’s here</TableHead>
									<TableHead className="max-sm:hidden">Added</TableHead>
									<TableHead className="w-0 text-end">
										<span className="sr-only">Decide</span>
									</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{items.map((item) => (
									<TableRow key={item.id}>
										<TableCell className="max-w-0 min-w-48">
											<button
												type="button"
												className="block w-full truncate text-start font-medium hover:underline"
												onClick={() => setOpenId(item.id)}
											>
												{item.promotion.title}
											</button>
											<div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
												<KindBadge kind={item.kind} />
												{item.promotion.publisher.name}
											</div>
										</TableCell>
										<TableCell className="max-w-72 text-sm whitespace-normal text-muted-foreground max-md:hidden">
											{item.why.join('. ')}
											{sendLine(item) ? <div className="mt-1">{sendLine(item)}</div> : null}
										</TableCell>
										<TableCell className="text-sm text-muted-foreground max-sm:hidden">
											{item.when}
										</TableCell>
										<TableCell>
											<div className="flex justify-end gap-1">
												<Button
													size="icon-sm"
													variant="outline"
													aria-label={`${kindInfo[item.kind].approve}: ${item.promotion.title}`}
													onClick={() => queue.approve(item)}
												>
													<CheckIcon />
												</Button>
												<Button
													size="icon-sm"
													variant="outline"
													aria-label={`${kindInfo[item.kind].reject}: ${item.promotion.title}`}
													onClick={() => queue.askToReject(item)}
												>
													<XIcon />
												</Button>
											</div>
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					</div>
				)}
			</div>
			<Sheet open={opened !== null} onOpenChange={(open) => !open && setOpenId(null)}>
				<SheetContent className="gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-xl">
					{opened ? (
						<>
							<SheetHeader className="pe-12">
								<SheetTitle className="truncate">{opened.promotion.title}</SheetTitle>
								<SheetDescription>
									{opened.promotion.publisher.name} · {opened.when}
									{sendLine(opened) ? ` · ${sendLine(opened)}` : ''}
								</SheetDescription>
								<div className="flex flex-col gap-2 pt-2 text-sm">
									<div className="flex flex-wrap items-center gap-2">
										<KindBadge kind={opened.kind} />
										<span className="text-muted-foreground">{opened.why.join('. ')}</span>
									</div>
									<ItemActions queue={queue} item={opened} withVerify />
								</div>
							</SheetHeader>
							<div className="min-h-0 flex-1 border-t">
								<PromotionFrame promotion={opened.promotion} title={frameTitle(opened.promotion)} />
							</div>
						</>
					) : null}
				</SheetContent>
			</Sheet>
			<RejectDialog queue={queue} />
		</AdminShell>
	);
}
