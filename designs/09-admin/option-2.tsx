'use client';

// 09 Admin · Option 2: One publisher at a time
//
// Built on the shadcn dashboard-01 shell. Publishers down the left, waiting ones first;
// the chosen publisher fills the rest with its one action, its promotions and its own history.
// The full audit log is one click away in a sheet.
//
// Mobbin references (researched through the Mobbin MCP):
// - Reddit — https://mobbin.com/screens/ef1ae11f-e221-43cf-84d4-a723ad7ae8c0
//   Taken: a queue on the left and the chosen item beside it, with Approve at the top of the item.
// - Stripe — https://mobbin.com/screens/5423e185-8374-4b6c-a4a0-2d3ae9adc1d0
//   Taken: a quiet list of one-line rows grouped under small headings, details on the right.
// - Reddit — https://mobbin.com/screens/eea4f845-25fa-4742-a7b8-a17679e18719
//   Taken: removal asks for a reason from a list plus a note, and says the reason is logged.
import { ArrowLeftIcon, HistoryIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle
} from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import { PublisherAvatar } from '@/designs/04-search-subscriptions/parts/publisher-avatar';
import { adminStatusInfo } from './parts/admin-badge';
import { AdminShell } from './parts/admin-shell';
import { useAdmin } from './parts/admin-state';
import { AuditLines } from './parts/audit-lines';
import { PublisherDetail } from './parts/publisher-detail';
import { ReasonDialog } from './parts/reason-dialog';
import { SubjectSheet } from './parts/subject-sheet';

export default function OnePublisherAtATime() {
	const admin = useAdmin();
	const [selectedSlug, setSelectedSlug] = useState(admin.publishers[0].publisher.slug);
	const selected = admin.publisherBySlug(selectedSlug) ?? admin.publishers[0];
	// Phones show the list first, then the publisher that was tapped.
	const [picked, setPicked] = useState(false);
	const [logOpen, setLogOpen] = useState(false);

	const sections = [
		{ label: 'Waiting for approval', items: admin.waiting },
		{ label: 'Everyone else', items: admin.publishers.filter((p) => p.status !== 'pending') }
	].filter((section) => section.items.length > 0);

	return (
		<>
			<AdminShell
				title="Publishers"
				actions={
					<Button variant="outline" size="sm" onClick={() => setLogOpen(true)}>
						<HistoryIcon />
						Audit log
					</Button>
				}
			>
				{/* Below md the list and the publisher take turns; the phone shows one or the other. */}
				<div className="flex h-full">
					<nav
						aria-label="Publishers"
						className={cn(
							'w-full shrink-0 overflow-y-auto p-2 md:w-72 md:border-e',
							picked && 'max-md:hidden'
						)}
					>
						{sections.map((section) => (
							<div key={section.label}>
								<h2 className="px-2 pt-3 pb-1 text-xs font-medium text-muted-foreground">
									{section.label}
								</h2>
								<ul>
									{section.items.map((publisher) => {
										const info = adminStatusInfo[publisher.status];
										return (
											<li key={publisher.publisher.slug}>
												<button
													type="button"
													className="flex w-full items-center gap-2 rounded-md p-2 text-start text-sm outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current=true]:bg-accent"
													aria-current={selected.publisher.slug === publisher.publisher.slug}
													onClick={() => {
														setSelectedSlug(publisher.publisher.slug);
														setPicked(true);
													}}
												>
													<PublisherAvatar publisher={publisher.publisher} className="size-6" />
													<span className="min-w-0 flex-1 truncate">
														{publisher.publisher.name}
													</span>
													{publisher.status === 'suspended' ? (
														<info.icon
															className={cn('size-3.5', info.className)}
															aria-label={info.label}
														/>
													) : null}
												</button>
											</li>
										);
									})}
								</ul>
							</div>
						))}
					</nav>

					<div className={cn('min-w-0 flex-1 overflow-y-auto', !picked && 'max-md:hidden')}>
						<div className="mx-auto max-w-2xl p-4 md:p-8">
							<Button
								variant="ghost"
								size="sm"
								className="mb-4 md:hidden"
								onClick={() => setPicked(false)}
							>
								<ArrowLeftIcon className="rtl:rotate-180" />
								Publishers
							</Button>
							<PublisherDetail admin={admin} publisher={selected} />
						</div>
					</div>
				</div>
			</AdminShell>

			<Sheet open={logOpen} onOpenChange={setLogOpen}>
				<SheetContent className="gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-md">
					<SheetHeader>
						<SheetTitle>Audit log</SheetTitle>
						<SheetDescription>
							Everything admins have done, newest first. It can&apos;t be edited.
						</SheetDescription>
					</SheetHeader>
					<div className="overflow-y-auto p-4 pt-0">
						<AuditLines events={admin.events} />
					</div>
				</SheetContent>
			</Sheet>

			<SubjectSheet admin={admin} />
			<ReasonDialog admin={admin} />
		</>
	);
}
