'use client';

// 09 Admin · Option 1: Three plain tables
//
// Built on the shadcn dashboard-01 block: its shell and table layout. One table per job,
// nothing above it, and each row's one action as a button at the end.
//
// Mobbin references (researched through the Mobbin MCP):
// - Clerk — https://mobbin.com/screens/2e057059-0646-43b4-996c-75766cc0fd85
//   Taken: a bare table of avatar-and-name rows with the control for each row at its end.
// - Docusign — https://mobbin.com/screens/37a797e3-7d53-4362-9be0-5bc44b245773
//   Taken: a status badge column and one action button per row.
// - PlanetScale — https://mobbin.com/screens/8af442b9-2a21-43a6-a2b5-5b2ff3fbc79d
//   Taken: the audit log as a read-only table of who, a plain sentence, and when.
// - Lindy — https://mobbin.com/screens/44734cf5-29c5-4667-b1da-a3a3b70bef93
//   Taken: a destructive dialog that says what happens and asks for a reason from a list.
import { useState } from 'react';
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow
} from '@/components/ui/table';
import { cn } from '@/lib/utils';
import { PublisherAvatar } from '@/designs/04-search-subscriptions/parts/publisher-avatar';
import { formatCount } from '@/designs/mock/studio';
import { AdminBadge } from './parts/admin-badge';
import { AdminShell } from './parts/admin-shell';
import { sentence, useAdmin } from './parts/admin-state';
import { AdminTabs, type AdminSurface } from './parts/admin-tabs';
import { ReasonDialog } from './parts/reason-dialog';
import { SubjectAction } from './parts/subject-action';
import { SubjectSheet } from './parts/subject-sheet';

const rowButton =
	'rounded-sm text-start font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50';

export default function ThreePlainTables() {
	const admin = useAdmin();
	const [surface, setSurface] = useState<AdminSurface>('Publishers');

	return (
		<>
			<AdminShell title={surface} actions={<AdminTabs value={surface} onChange={setSurface} />}>
				{surface === 'Publishers' ? (
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead className="ps-4 lg:ps-6">Publisher</TableHead>
								<TableHead>Status</TableHead>
								<TableHead className="max-lg:hidden">Since</TableHead>
								<TableHead className="text-end max-md:hidden">Followers</TableHead>
								<TableHead className="pe-4 lg:pe-6">
									<span className="sr-only">Action</span>
								</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{admin.publishers.map((publisher) => (
								<TableRow key={publisher.publisher.slug}>
									<TableCell className="w-full max-w-0 ps-4 lg:ps-6">
										<span className="flex items-center gap-3">
											<PublisherAvatar publisher={publisher.publisher} />
											<button
												type="button"
												className={cn(rowButton, 'min-w-0 truncate')}
												onClick={() => admin.view({ kind: 'publisher', publisher })}
											>
												{publisher.publisher.name}
											</button>
										</span>
									</TableCell>
									<TableCell>
										<AdminBadge status={publisher.status} />
									</TableCell>
									<TableCell className="text-muted-foreground first-letter:uppercase max-lg:hidden">
										{publisher.since}
									</TableCell>
									<TableCell className="text-end tabular-nums max-md:hidden">
										{formatCount(publisher.publisher.followers)}
									</TableCell>
									<TableCell className="pe-4 text-end lg:pe-6">
										<SubjectAction admin={admin} subject={{ kind: 'publisher', publisher }} />
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				) : surface === 'Promotions' ? (
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead className="ps-4 lg:ps-6">Promotion</TableHead>
								<TableHead>Status</TableHead>
								<TableHead className="max-lg:hidden">Published</TableHead>
								<TableHead className="text-end max-md:hidden">Reports</TableHead>
								<TableHead className="pe-4 lg:pe-6">
									<span className="sr-only">Action</span>
								</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{admin.promotions.map((promotion) => (
								<TableRow key={promotion.id}>
									<TableCell className="max-w-0 ps-4 lg:ps-6">
										<button
											type="button"
											className={cn(rowButton, 'block max-w-full truncate')}
											onClick={() => admin.view({ kind: 'promotion', promotion })}
										>
											{promotion.promotion.title}
										</button>
										<span className="block truncate text-xs text-muted-foreground">
											{promotion.promotion.publisher.name}
										</span>
									</TableCell>
									<TableCell>
										<AdminBadge status={promotion.status} />
									</TableCell>
									<TableCell className="text-muted-foreground max-lg:hidden">
										{promotion.published}
									</TableCell>
									<TableCell className="text-end tabular-nums max-md:hidden">
										{promotion.reports || '—'}
									</TableCell>
									<TableCell className="pe-4 text-end lg:pe-6">
										<SubjectAction admin={admin} subject={{ kind: 'promotion', promotion }} />
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				) : (
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead className="ps-4 lg:ps-6">Who</TableHead>
								<TableHead className="w-2/5">What</TableHead>
								<TableHead className="w-1/3 max-md:hidden">Reason</TableHead>
								<TableHead className="pe-4 text-end lg:pe-6">When</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{admin.events.map((event) => (
								<TableRow key={event.id}>
									<TableCell className="ps-4 font-medium lg:ps-6">{event.actor}</TableCell>
									<TableCell className="max-w-0 truncate first-letter:uppercase">
										{sentence(event)}
									</TableCell>
									<TableCell className="max-w-0 truncate text-muted-foreground max-md:hidden">
										{event.reason ?? '—'}
										{event.note ? ` · ${event.note}` : ''}
									</TableCell>
									<TableCell className="pe-4 text-end text-muted-foreground tabular-nums lg:pe-6">
										{event.day}, {event.time}
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				)}
			</AdminShell>

			<SubjectSheet admin={admin} />
			<ReasonDialog admin={admin} />
		</>
	);
}
