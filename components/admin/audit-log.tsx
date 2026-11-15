'use client';

// The full audit log, from the chosen design (09): one click away from Publishers and Users, in
// a side sheet, newest first. Since issue 65 (design 17) it filters by what was done and when,
// and Export downloads the filtered log as CSV. It reads only while open.
import { useConvex, usePaginatedQuery } from 'convex/react';
import { DownloadIcon, HistoryIcon } from 'lucide-react';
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
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { api } from '@/convex/_generated/api';
import { auditGroupLabels, maxAuditExport, type AuditGroup } from '@/convex/lib/auditGroups';
import { auditCsv, auditCsvName } from '@/lib/audit-csv';
import { AuditLines, auditVerbs } from './audit-lines';

const pageSize = 25;
const day = 24 * 60 * 60 * 1000;

type When = 'all' | 'month' | 'week';
const whenDays: Record<Exclude<When, 'all'>, number> = { month: 30, week: 7 };

function download(csv: string) {
	const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
	const link = document.createElement('a');
	link.href = url;
	link.download = auditCsvName();
	link.click();
	URL.revokeObjectURL(url);
}

export function AuditLog() {
	const [open, setOpen] = useState(false);
	const [group, setGroup] = useState<AuditGroup | undefined>(undefined);
	const [when, setWhen] = useState<When>('all');
	// Fixed when the filter is chosen, so the query doesn't change with the clock.
	const [since, setSince] = useState<number | undefined>(undefined);
	const [exporting, setExporting] = useState(false);
	const [problem, setProblem] = useState<string | null>(null);
	const convex = useConvex();
	const filters = { group, since };
	const { results, status, loadMore } = usePaginatedQuery(
		api.admin.auditLog,
		open ? filters : 'skip',
		{ initialNumItems: pageSize }
	);

	const onExport = async () => {
		setExporting(true);
		setProblem(null);
		try {
			const { lines, more } = await convex.query(api.admin.auditExport, filters);
			download(auditCsv(lines, auditVerbs));
			if (more) {
				setProblem(
					`Only the newest ${maxAuditExport.toLocaleString('en-US')} lines are in the file. Narrow the filters to get older ones.`
				);
			}
		} catch {
			setProblem('The export didn’t go through. Try again.');
		} finally {
			setExporting(false);
		}
	};

	return (
		<>
			<Button variant="outline" size="sm" onClick={() => setOpen(true)}>
				<HistoryIcon />
				Audit log
			</Button>
			<Sheet open={open} onOpenChange={setOpen}>
				<SheetContent className="gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-lg">
					<SheetHeader>
						<SheetTitle>Audit log</SheetTitle>
						<SheetDescription>
							Everything admins have done, newest first. It can&apos;t be edited.
						</SheetDescription>
					</SheetHeader>
					<div className="grid gap-4 overflow-y-auto p-4 pt-0">
						<div className="grid gap-2">
							<ToggleGroup
								variant="outline"
								size="sm"
								value={[group ?? 'all']}
								onValueChange={(value) => {
									const next = value[0];
									setGroup(!next || next === 'all' ? undefined : (next as AuditGroup));
								}}
								aria-label="What"
								className="flex-wrap"
							>
								<ToggleGroupItem value="all">All</ToggleGroupItem>
								{Object.entries(auditGroupLabels).map(([value, label]) => (
									<ToggleGroupItem key={value} value={value}>
										{label}
									</ToggleGroupItem>
								))}
							</ToggleGroup>
							<div className="flex flex-wrap items-center gap-2">
								<ToggleGroup
									variant="outline"
									size="sm"
									value={[when]}
									onValueChange={(value) => {
										const next = value[0] as When | undefined;
										if (!next) return;
										setWhen(next);
										setSince(next === 'all' ? undefined : Date.now() - whenDays[next] * day);
									}}
									aria-label="When"
								>
									<ToggleGroupItem value="all">Any time</ToggleGroupItem>
									<ToggleGroupItem value="month">Last 30 days</ToggleGroupItem>
									<ToggleGroupItem value="week">Last 7 days</ToggleGroupItem>
								</ToggleGroup>
								<Button
									variant="outline"
									size="sm"
									className="ms-auto"
									disabled={exporting}
									focusableWhenDisabled
									onClick={onExport}
								>
									<DownloadIcon />
									{exporting ? 'Exporting…' : 'Export CSV'}
								</Button>
							</div>
							{problem ? (
								<output className="block text-sm text-muted-foreground">{problem}</output>
							) : null}
						</div>
						{status === 'LoadingFirstPage' ? (
							<div className="grid gap-3" aria-busy="true">
								<output className="sr-only">Loading the audit log…</output>
								<Skeleton className="h-10 w-full" />
								<Skeleton className="h-10 w-full" />
							</div>
						) : (
							<AuditLines events={results} />
						)}
						{status === 'CanLoadMore' || status === 'LoadingMore' ? (
							<Button
								variant="outline"
								size="sm"
								className="justify-self-center"
								disabled={status === 'LoadingMore'}
								focusableWhenDisabled
								onClick={() => loadMore(pageSize)}
							>
								Load more
							</Button>
						) : null}
					</div>
				</SheetContent>
			</Sheet>
		</>
	);
}
