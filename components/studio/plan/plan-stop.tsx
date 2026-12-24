'use client';

// Where a plan's limit stops a send (issue 78, design 36 option 1): the promotion is saved, and
// the ways on are waiting for another month, when that helps, and a larger plan.
import Link from 'next/link';
import { useState } from 'react';
import { Button, buttonVariants } from '@/components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle
} from '@/components/ui/dialog';
import { nextMonth, planFor, plans, type PlanLimit } from '@/convex/lib/plans';
import { limitReached, monthName, price } from '@/lib/plans';
import { atLabel } from '@/lib/rate-limits';
import { formatCount, planHref } from '@/lib/studio';

/** The first 9:00 in the morning, here, of the month after the one that is full. */
export function morningAfter(month: number) {
	const from = nextMonth(month);
	const at = new Date(from);
	at.setHours(9, 0, 0, 0);
	// Months are counted in UTC, so 9:00 on the reader's date may still be the month before.
	if (at.getTime() < from) at.setDate(at.getDate() + 1);
	// West of UTC the month starts on the evening before; wait for the 1st here too.
	while (at.getMonth() !== new Date(from).getUTCMonth()) at.setDate(at.getDate() + 1);
	return at.getTime();
}

/** The smallest plan with room for this send, if there is one. */
const largerFor = ({ plan, kind, used }: PlanLimit) =>
	planFor(plan, kind, kind === 'sends' ? used + 1 : used);

export function PlanStop({
	limit,
	fixed,
	onSchedule,
	onClose
}: {
	limit: PlanLimit;
	/** Its date can't move, as a series' issue's can't. */
	fixed: boolean;
	/** Resolves to null once scheduled, or to what to say when it was refused. */
	onSchedule: (at: number) => Promise<string | null>;
	onClose: () => void;
}) {
	const [busy, setBusy] = useState(false);
	const [refusal, setRefusal] = useState<string | null>(null);
	const { kind, plan, month } = limit;
	const wait = kind === 'sends' && month !== undefined && !fixed ? morningAfter(month) : null;
	const larger = largerFor(limit);
	return (
		<Dialog open onOpenChange={(open) => !open && onClose()}>
			<DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto">
				<DialogHeader>
					<DialogTitle className="pr-6 leading-snug">{limitReached(limit)}</DialogTitle>
					<DialogDescription>
						This promotion is saved. Nothing was sent or charged.
						{fixed && kind === 'sends'
							? ' It belongs to a series, so it can’t wait for another month. Its draft stays for the next date.'
							: null}
					</DialogDescription>
				</DialogHeader>
				<div className="grid gap-2">
					{wait !== null ? (
						<Way
							title={`Wait until ${monthName(nextMonth(month!))}`}
							action={
								<Button
									size="sm"
									variant="outline"
									disabled={busy}
									onClick={() => {
										setBusy(true);
										void onSchedule(wait).then((refused) => {
											setRefusal(refused);
											setBusy(false);
										});
									}}
								>
									{busy ? 'Scheduling…' : 'Schedule'}
								</Button>
							}
						>
							It goes out {atLabel(wait)}, as one of {monthName(nextMonth(month!))}’s sends.
						</Way>
					) : null}
					{larger ? (
						<Way
							title={`Move up to ${plans[larger].name}, ${price(plans[larger].monthly)} a month`}
							action={
								<Link href={planHref} className={buttonVariants({ size: 'sm' })}>
									See plans
								</Link>
							}
						>
							{kind === 'followers'
								? `Up to ${formatCount(plans[larger].limits.followers)} followers.`
								: `${plans[larger].limits.sends} sends a month.`}
						</Way>
					) : wait === null ? (
						<p className="text-sm">{plans[plan].name} is the largest plan there is.</p>
					) : null}
				</div>
				{refusal ? (
					<p role="alert" className="text-sm text-destructive">
						{refusal}
					</p>
				) : null}
			</DialogContent>
		</Dialog>
	);
}

/** One way on: what it does and its button. */
function Way({
	title,
	children,
	action
}: {
	title: string;
	children: React.ReactNode;
	action: React.ReactNode;
}) {
	return (
		<div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 text-sm">
			<div className="grid min-w-0 flex-1 basis-52 gap-0.5">
				<p className="font-medium">{title}</p>
				<p className="text-muted-foreground">{children}</p>
			</div>
			{action}
		</div>
	);
}

/** Said at the start of the Publish panel, so nobody finds out only at the end. */
export function PlanNotice({ limit, fixed }: { limit: PlanLimit; fixed: boolean }) {
	const later = limit.kind === 'sends' && !fixed;
	return (
		<p className="rounded-lg border bg-muted/40 p-3 text-sm">
			{limitReached(limit)}.{' '}
			{later
				? `You can still schedule this for ${monthName(nextMonth(limit.month!))} or later.`
				: largerFor(limit)
					? 'This can’t go out until you move to a larger plan.'
					: `This can’t go out, and ${plans[limit.plan].name} is the largest plan there is.`}{' '}
			<Link href={planHref} className="font-medium underline underline-offset-4">
				See plans
			</Link>
		</p>
	);
}
