'use client';

// What subscribers have reported (issue 54; the owner's choice, noted under design 09): a button
// in the admin's header opens a side sheet of reported promotions, most reports first. Each opens
// the promotion's own sheet, where Take down is. It reads every report, so only while open.
import { useQuery } from 'convex/react';
import { FlagIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle
} from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/convex/_generated/api';
import type { Id } from '@/convex/_generated/dataModel';
import { formatReports } from '@/lib/admin';
import { PromotionSheet } from './admin-promotion';

export function AdminReports() {
	const [open, setOpen] = useState(false);
	const [viewing, setViewing] = useState<Id<'promotions'> | null>(null);
	const reports = useQuery(api.admin.reports, open ? {} : 'skip');

	return (
		<>
			<Button variant="outline" size="sm" onClick={() => setOpen(true)}>
				<FlagIcon />
				Reports
			</Button>
			<Sheet open={open} onOpenChange={setOpen}>
				<SheetContent className="gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-md">
					<SheetHeader>
						<SheetTitle>Reports</SheetTitle>
						<SheetDescription>
							Promotions subscribers have reported, most reports first.
						</SheetDescription>
					</SheetHeader>
					<div className="overflow-y-auto p-4 pt-0">
						{reports === undefined ? (
							<div className="grid gap-2" aria-busy="true">
								<output className="sr-only">Loading reports…</output>
								<Skeleton className="h-12 w-full" />
								<Skeleton className="h-12 w-full" />
							</div>
						) : reports.length === 0 ? (
							<p className="text-sm text-muted-foreground">Nothing has been reported.</p>
						) : (
							<ul className="divide-y rounded-lg border text-sm">
								{reports.map((report) => (
									<li key={report.promotionId}>
										<button
											type="button"
											className="block w-full p-3 text-start outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
											onClick={() => setViewing(report.promotionId)}
										>
											<span className="block truncate font-medium">{report.title}</span>
											<span className="block text-xs text-muted-foreground">
												{report.publisher} · {formatReports(report.count)} · {report.latestReason}
												{report.status === 'removed' ? ' · Taken down' : ''}
											</span>
										</button>
									</li>
								))}
							</ul>
						)}
					</div>
				</SheetContent>
			</Sheet>
			<PromotionSheet promotionId={viewing} onClose={() => setViewing(null)} />
		</>
	);
}
