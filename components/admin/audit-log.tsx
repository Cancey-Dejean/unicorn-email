'use client';

// The full audit log, from the chosen design (09): one click away from Publishers, in a side
// sheet, newest first. It reads only while open.
import { usePaginatedQuery } from 'convex/react';
import { HistoryIcon } from 'lucide-react';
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
import { AuditLines } from './audit-lines';

const pageSize = 25;

export function AuditLog() {
	const [open, setOpen] = useState(false);
	const { results, status, loadMore } = usePaginatedQuery(api.admin.auditLog, open ? {} : 'skip', {
		initialNumItems: pageSize
	});

	return (
		<>
			<Button variant="outline" size="sm" onClick={() => setOpen(true)}>
				<HistoryIcon />
				Audit log
			</Button>
			<Sheet open={open} onOpenChange={setOpen}>
				<SheetContent className="gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-md">
					<SheetHeader>
						<SheetTitle>Audit log</SheetTitle>
						<SheetDescription>
							Everything admins have done, newest first. It can&apos;t be edited.
						</SheetDescription>
					</SheetHeader>
					<div className="grid gap-4 overflow-y-auto p-4 pt-0">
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
