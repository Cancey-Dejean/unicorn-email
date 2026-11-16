'use client';

// 19 Analytics · Option 1: Numbers in the list
//
// The Promotions list carries each sent promotion's numbers in columns: delivered, opened,
// favorited and unfollowed, as rates beside the counts. A row opens a side sheet with the
// funnel. Totals for the last 30 days sit above the table.
//
// Mobbin references (researched through the Mobbin MCP):
// - Loops — https://mobbin.com/screens/116994c2-d023-4a15-8b04-c091822348bf
//   Taken: sends and open rate as quiet columns in the campaign list itself.
// - Customer.io — https://mobbin.com/screens/c58a8a79-3c1b-4e54-8ffc-8e02ebdcc519
//   Taken: a rate with its count under it, and a totals row above the campaigns.
// - Kajabi — https://mobbin.com/screens/1bd7d306-6cb4-4e55-807c-691dfa810209
//   Taken: a dash where there's nothing to show yet, rather than a misleading 0%.
import { useState } from 'react';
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
import { StudioShell } from '@/designs/06-studio-lists/parts/studio-shell';
import { Funnel } from './parts/funnel';
import { PrivacyNote } from './parts/privacy-note';
import { count, rate, sent, shown, type PromotionStats } from './parts/stats';

const totals = sent.reduce(
	(sum, s) => ({
		delivered: sum.delivered + s.delivered,
		opened: sum.opened + s.opened,
		favorited: sum.favorited + s.favorited,
		unfollowed: sum.unfollowed + s.unfollowed
	}),
	{ delivered: 0, opened: 0, favorited: 0, unfollowed: 0 }
);

function Rate({ part, of }: { part: number; of: number }) {
	return (
		<span className="grid text-end">
			<span className="tabular-nums">{rate(part, of)}</span>
			<span className="text-xs text-muted-foreground tabular-nums">
				{shown(of) ? count(part) : ''}
			</span>
		</span>
	);
}

export default function NumbersInTheList() {
	const [open, setOpen] = useState<PromotionStats | null>(null);
	return (
		<StudioShell title="Promotions">
			<div className="mx-auto grid max-w-5xl gap-4 p-4 md:p-6">
				<dl className="grid grid-cols-2 gap-3 rounded-lg border p-4 sm:grid-cols-4">
					{[
						{ label: 'Delivered, last 30 days', value: count(totals.delivered) },
						{ label: 'Opened', value: rate(totals.opened, totals.delivered) },
						{ label: 'Favorited', value: rate(totals.favorited, totals.delivered) },
						{ label: 'Unfollowed after', value: rate(totals.unfollowed, totals.delivered) }
					].map((stat) => (
						<div key={stat.label}>
							<dt className="text-xs text-muted-foreground">{stat.label}</dt>
							<dd className="text-xl font-semibold tabular-nums">{stat.value}</dd>
						</div>
					))}
				</dl>
				<div className="overflow-x-auto rounded-lg border">
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Promotion</TableHead>
								<TableHead className="text-end">Delivered</TableHead>
								<TableHead className="text-end">Opened</TableHead>
								<TableHead className="text-end">Favorited</TableHead>
								<TableHead className="text-end">Unfollowed</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{sent.map((s) => (
								<TableRow key={s.id} className="cursor-pointer" onClick={() => setOpen(s)}>
									<TableCell className="max-w-72">
										<button
											type="button"
											className="block w-full truncate text-start font-medium outline-none focus-visible:underline"
											onClick={(event) => {
												event.stopPropagation();
												setOpen(s);
											}}
										>
											{s.title}
										</button>
										<span className="text-xs text-muted-foreground">Sent {s.sentOn}</span>
									</TableCell>
									<TableCell className="text-end tabular-nums">{count(s.delivered)}</TableCell>
									<TableCell>
										<Rate part={s.opened} of={s.delivered} />
									</TableCell>
									<TableCell>
										<Rate part={s.favorited} of={s.delivered} />
									</TableCell>
									<TableCell>
										<Rate part={s.unfollowed} of={s.delivered} />
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				</div>
				<PrivacyNote />
			</div>
			<Sheet open={open !== null} onOpenChange={(next) => !next && setOpen(null)}>
				<SheetContent className="gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-md">
					<SheetHeader>
						<SheetTitle>{open?.title}</SheetTitle>
						<SheetDescription>Sent {open?.sentOn}. Totals since then.</SheetDescription>
					</SheetHeader>
					{open ? (
						<div className="grid gap-5 p-4 pt-0">
							<Funnel stats={open} />
							{shown(open.delivered) ? (
								<p className="text-sm">
									<span className="font-medium">{count(open.unfollowed)}</span>{' '}
									<span className="text-muted-foreground">
										unfollowed within a week of it arriving
									</span>
								</p>
							) : null}
							<PrivacyNote />
						</div>
					) : null}
				</SheetContent>
			</Sheet>
		</StudioShell>
	);
}
