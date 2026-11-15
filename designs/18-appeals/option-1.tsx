'use client';

// 18 Notices and appeals · Option 1: On the thing itself
//
// The notice sits where the publisher meets the decision: a banner over the studio, and the
// taken-down promotion's row. Either opens one dialog with what was decided, the reason and
// what it means, and Appeal at the bottom; the appeal's progress shows in the same dialog.
//
// Mobbin references (researched through the Mobbin MCP):
// - TikTok — https://mobbin.com/screens/50fc627d-79ca-4b2b-810a-9b5cc9423a91
//   Taken: a banner over the studio opening a dialog with the item, the reason, and Appeal.
// - TikTok — https://mobbin.com/screens/52ceb8ef-8046-4211-8e94-a33cd1aed69b
//   Taken: the same dialog turning into "Appeal received", the reason kept beside it.
// - Stripe — https://mobbin.com/screens/b24bf79e-1acc-4d99-9f38-b81aa68daaf8
//   Taken: "what happened and what do I need to do now" said plainly, with the review's progress.
import { ChevronRightIcon, EyeOffIcon, ScaleIcon, TriangleAlertIcon } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle
} from '@/components/ui/dialog';
import { StudioShell } from '@/designs/06-studio-lists/parts/studio-shell';
import { promotions } from '@/designs/mock/data';
import { cn } from '@/lib/utils';
import { AdminAppeal } from './parts/admin-appeal';
import { AppealBadge } from './parts/appeal-badge';
import { AppealForm } from './parts/appeal-form';
import { AppealOutcome } from './parts/appeal-outcome';
import { useAppeal, type Appeal } from './parts/appeals';
import { Controls, type View } from './parts/controls';

const rows = [
	{ title: promotions.autumnTable.title, sent: 'Nov 10', takenDown: true },
	{ title: 'Workshop open day: Saturday 10–4', sent: 'Oct 28', takenDown: false },
	{ title: 'New: the walnut side table', sent: 'Oct 14', takenDown: false }
];

export default function OnTheThing() {
	const appeal = useAppeal();
	const [view, setView] = useState<View>('publisher');
	const [open, setOpen] = useState(false);
	const { notice, status } = appeal;
	const controls = <Controls appeal={appeal} view={view} onView={setView} />;

	if (view === 'admin') {
		return (
			<>
				{controls}
				<AdminAppeal appeal={appeal} />
			</>
		);
	}

	const reversed = status === 'reversed';
	return (
		<StudioShell title="Promotions">
			{controls}
			{reversed ? null : (
				<button
					type="button"
					onClick={() => setOpen(true)}
					className={cn(
						'flex w-full items-center gap-3 border-b px-4 py-2.5 text-start text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50 md:px-6',
						notice.kind === 'suspension'
							? 'bg-destructive/10 text-destructive'
							: 'bg-amber-500/10 text-amber-800 dark:text-amber-300'
					)}
				>
					<TriangleAlertIcon className="size-4 shrink-0" />
					<span className="min-w-0 flex-1 truncate">
						{notice.kind === 'takedown'
							? `“${notice.subject}” was taken down: ${notice.reason}`
							: `${notice.subject} is suspended: ${notice.reason}. You can’t publish for now.`}
					</span>
					{status !== 'none' ? <AppealBadge status={status} className="bg-background" /> : null}
					<span className="shrink-0 font-medium">See why</span>
					<ChevronRightIcon className="size-4 shrink-0" />
				</button>
			)}
			<div className="mx-auto max-w-4xl p-4 md:p-6">
				<ul className="divide-y rounded-lg border text-sm">
					{rows.map((row) => {
						const down = row.takenDown && notice.kind === 'takedown' && !reversed;
						return (
							<li key={row.title} className="flex items-center gap-3 p-3">
								<span className="min-w-0 flex-1">
									<span className="block truncate font-medium">{row.title}</span>
									<span className="text-muted-foreground">Sent {row.sent}</span>
								</span>
								{down ? (
									<>
										<Badge variant="outline" className="gap-1 text-destructive">
											<EyeOffIcon />
											Taken down
										</Badge>
										<Button size="sm" variant="outline" onClick={() => setOpen(true)}>
											See why
										</Button>
									</>
								) : (
									<Badge variant="outline">Sent</Badge>
								)}
							</li>
						);
					})}
				</ul>
			</div>
			<NoticeDialog appeal={appeal} open={open} onOpenChange={setOpen} />
		</StudioShell>
	);
}

function NoticeDialog({
	appeal,
	open,
	onOpenChange
}: {
	appeal: Appeal;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const { notice, status } = appeal;
	const [appealing, setAppealing] = useState(false);
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-lg">
				<DialogHeader>
					<DialogTitle>{status === 'waiting' ? 'Appeal received' : notice.title}</DialogTitle>
					<DialogDescription>
						Decided by Unicorn Email’s admins on {notice.decidedOn}.
					</DialogDescription>
				</DialogHeader>
				<div className="grid gap-3 text-sm">
					<section className="rounded-lg border p-3">
						<h3 className="text-xs font-medium text-muted-foreground">
							{notice.kind === 'takedown' ? 'Promotion' : 'Publisher'}
						</h3>
						<p className="font-medium">{notice.subject}</p>
					</section>
					<section className="rounded-lg border p-3">
						<h3 className="text-xs font-medium text-muted-foreground">Reason</h3>
						<p className="font-medium">{notice.reason}</p>
						<p className="text-muted-foreground">{notice.explanation}</p>
					</section>
					<ul className="list-disc space-y-1 ps-5 text-muted-foreground">
						{notice.effects.map((line) => (
							<li key={line}>{line}</li>
						))}
					</ul>
					{status === 'none' ? (
						appealing ? (
							<AppealForm appeal={appeal} id="dialog-appeal" />
						) : (
							<Button className="justify-self-end" onClick={() => setAppealing(true)}>
								<ScaleIcon />
								Appeal
							</Button>
						)
					) : (
						<AppealOutcome appeal={appeal} />
					)}
				</div>
			</DialogContent>
		</Dialog>
	);
}
