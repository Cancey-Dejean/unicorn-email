'use client';

// A brand's reports (design 38): one case per promotion, which the brand closes, saying what it did,
// or sends to Unicorn Email. It sees the reason, how many and the day, never who or their note.
import { useMutation, useQuery } from 'convex/react';
import type { FunctionReturnType } from 'convex/server';
import { ConvexError } from 'convex/values';
import {
	CheckIcon,
	ClockIcon,
	ExternalLinkIcon,
	ForwardIcon,
	PencilIcon,
	ShieldCheckIcon
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { StateMessage } from '@/components/inbox/states';
import { PreviewDialog } from '@/components/studio/lists/preview-dialog';
import { useStudioPublisher } from '@/components/studio/lists/use-studio-publisher';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { api } from '@/convex/_generated/api';
import type { Id } from '@/convex/_generated/dataModel';
import {
	caseDays,
	daysLeft,
	maxCaseReplyLength,
	reportsAfterClosing
} from '@/convex/lib/reportRouting';
import { formatReceived } from '@/lib/inbox';
import { editorHref } from '@/lib/studio';
import { cn } from '@/lib/utils';
import { AllClear, Quote, ReportList, ReportRow, type Show } from './report-list';

type Case = FunctionReturnType<typeof api.moderation.cases>[number];
type CaseEvent = Case['events'][number];

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;
const reportCount = (item: Case) => item.reasons.reduce((sum, { count }) => sum + count, 0);
const reasonLine = (item: Case) =>
	item.reasons.map(({ reason, count }) => `${reason} (${count})`).join(', ');

const utcDay = new Intl.DateTimeFormat('en-US', {
	month: 'short',
	day: 'numeric',
	timeZone: 'UTC'
});
/** Reports come with their day only, in UTC. */
const when = (event: CaseEvent) =>
	event.kind === 'reports' ? utcDay.format(event.at) : formatReceived(event.at);

function eventText(event: CaseEvent) {
	switch (event.kind) {
		case 'reports':
			return `${plural(event.count, 'report')}: ${event.reason}`;
		case 'closed':
			return `${event.by} closed it`;
		case 'escalated':
			return event.why === 'sent'
				? `${event.by} sent it to Unicorn Email`
				: event.why === 'overdue'
					? `Nobody closed it in ${caseDays} days, so it went to Unicorn Email`
					: `${reportsAfterClosing} more readers reported it, so it went to Unicorn Email`;
		case 'decided':
			return event.outcome === 'kept' ? 'Unicorn Email kept it up' : 'Unicorn Email took it down';
	}
}

export function BrandCases() {
	const publisher = useStudioPublisher();
	if (!publisher) return null;
	if (publisher.role === 'designer') {
		return (
			<StateMessage
				words={{
					icon: ShieldCheckIcon,
					title: `You don’t answer reports for ${publisher.name}`,
					description:
						'You’re a designer there. Choose another brand at the top of the sidebar to see its reports.'
				}}
			/>
		);
	}
	return <Cases key={publisher._id} publisherId={publisher._id} />;
}

function Cases({ publisherId }: { publisherId: Id<'publishers'> }) {
	const cases = useQuery(api.moderation.cases, { publisherId });
	const [show, setShow] = useState<Show>('open');
	const [chosen, setChosen] = useState<Id<'reportCases'> | null>(null);
	const [reading, setReading] = useState(false);
	const shown = (cases ?? []).filter(
		(c) => show === 'all' || (c.status === 'open') === (show === 'open')
	);
	// A case stays open beside the list after it's closed, so its answer can be read back.
	const item = cases?.find((c) => c._id === chosen) ?? shown[0];
	return (
		<ReportList
			show={show}
			onShow={(next) => {
				setShow(next);
				setChosen(null);
			}}
			waiting={cases?.filter((c) => c.status === 'open').length}
			empty={shown.length === 0}
			reading={reading}
			onBack={() => setReading(false)}
			rows={shown.map((c) => (
				<ReportRow
					key={c._id}
					current={c._id === item?._id}
					onClick={() => {
						setChosen(c._id);
						setReading(true);
					}}
				>
					<span className="flex w-full items-center justify-between gap-2">
						<span className="truncate text-sm font-medium">{c.title}</span>
						<span className="shrink-0 text-xs text-muted-foreground">{when(c.events.at(-1)!)}</span>
					</span>
					<span className="w-full truncate text-xs text-muted-foreground">{reasonLine(c)}</span>
					<CaseBadge item={c} />
				</ReportRow>
			))}
		>
			{item ? (
				<CaseDetail key={item._id} item={item} onSettled={() => setChosen(item._id)} />
			) : (
				<AllClear>When readers report one of your promotions, it shows up here.</AllClear>
			)}
		</ReportList>
	);
}

/** How long is left while it's open, else where it ended up. */
function CaseBadge({ item }: { item: Case }) {
	if (item.status === 'open') {
		const left = daysLeft(item.dueDay);
		return (
			<Badge variant="outline" className={cn(left <= 1 && 'text-amber-700 dark:text-amber-400')}>
				<ClockIcon />
				{left === 0 ? 'Last day' : `${plural(left, 'day')} left`}
			</Badge>
		);
	}
	const last = item.events.at(-1);
	return (
		<Badge variant="secondary">
			{item.status === 'closed' ? (
				<>
					<CheckIcon />
					Closed
				</>
			) : item.status === 'escalated' ? (
				<>
					<ForwardIcon />
					With Unicorn Email
				</>
			) : (
				<>
					<ShieldCheckIcon />
					{last?.kind === 'decided' && last.outcome === 'removed' ? 'Taken down' : 'Kept'}
				</>
			)}
		</Badge>
	);
}

function CaseDetail({ item, onSettled }: { item: Case; onSettled: () => void }) {
	const [seeing, setSeeing] = useState(false);
	return (
		<>
			<header className="grid justify-items-start gap-3">
				<CaseBadge item={item} />
				<div>
					<h2 className="text-lg font-semibold wrap-anywhere">{item.title}</h2>
					<p className="text-sm text-muted-foreground">
						{plural(reportCount(item), 'report')} from readers
					</p>
				</div>
				<div className="flex flex-wrap gap-2">
					<Button size="sm" variant="outline" onClick={() => setSeeing(true)}>
						<ExternalLinkIcon />
						See the promotion
					</Button>
					{item.status === 'open' && item.templateId && !item.removed ? (
						<Button
							size="sm"
							variant="outline"
							nativeButton={false}
							render={<Link href={editorHref(item.templateId)} />}
						>
							<PencilIcon />
							Fix it in the editor
						</Button>
					) : null}
				</div>
			</header>
			<div className="grid gap-2 text-sm">
				<ul className="divide-y rounded-lg border">
					{item.reasons.map(({ reason, count }) => (
						<li key={reason} className="flex justify-between gap-3 px-3 py-2">
							<span>{reason}</span>
							<span className="text-muted-foreground tabular-nums">{plural(count, 'report')}</span>
						</li>
					))}
				</ul>
				<p className="text-xs text-muted-foreground">
					Reports are private: you don’t see who sent them or what they wrote.
				</p>
			</div>
			<ol aria-label="History" className="grid gap-4 border-s ps-4 text-sm">
				{item.events.map((event) => {
					const words =
						event.kind === 'closed'
							? event.reply
							: event.kind === 'escalated'
								? event.message
								: undefined;
					return (
						<li key={`${event.at}-${eventText(event)}`} className="grid gap-1.5">
							<span className="flex flex-wrap justify-between gap-x-3">
								<span>{eventText(event)}</span>
								<span className="text-xs text-muted-foreground">{when(event)}</span>
							</span>
							{words ? <Quote>{words}</Quote> : null}
						</li>
					);
				})}
			</ol>
			{item.status === 'open' ? (
				<div className="border-t pt-6">
					<CaseForm item={item} onSettled={onSettled} />
				</div>
			) : null}
			{seeing ? (
				<PreviewDialog
					promotion={{
						_id: item.promotionId,
						title: item.title,
						status: item.removed ? 'removed' : 'published',
						preview: undefined,
						draftId: undefined
					}}
					onClose={() => setSeeing(false)}
				/>
			) : null}
		</>
	);
}

const problemWith = (error: unknown) =>
	error instanceof ConvexError && (error.data as { code?: string } | null)?.code === 'WRONG_STATUS'
		? 'Someone else has already settled this.'
		: 'That didn’t go through. Try again.';

/** Close it with what was done, or send it on. Fixing the promotion first is a link to the editor. */
function CaseForm({ item, onSettled }: { item: Case; onSettled: () => void }) {
	const close = useMutation(api.moderation.close);
	const [reply, setReply] = useState('');
	const [sending, setSending] = useState(false);
	const [busy, setBusy] = useState(false);
	const [problem, setProblem] = useState<string | null>(null);
	const left = daysLeft(item.dueDay);
	const submit = async (event: React.FormEvent) => {
		event.preventDefault();
		if (busy || !reply.trim()) return;
		setBusy(true);
		setProblem(null);
		// Before it leaves the list, so it stays beside it.
		onSettled();
		try {
			await close({ caseId: item._id, reply });
		} catch (error) {
			setProblem(problemWith(error));
			setBusy(false);
		}
	};
	return (
		<>
			<form className="grid gap-3" onSubmit={submit}>
				<div className="grid gap-2">
					<Label htmlFor="case-reply">What did you do about it?</Label>
					<Textarea
						id="case-reply"
						rows={3}
						maxLength={maxCaseReplyLength}
						aria-describedby="case-reply-help"
						value={reply}
						onChange={(event) => setReply(event.target.value)}
						placeholder="For example: the price was wrong, and I’ve updated the promotion"
					/>
					<p id="case-reply-help" className="text-xs text-muted-foreground">
						Your team and Unicorn Email can read this. Readers can’t.
					</p>
				</div>
				{problem ? (
					<p role="alert" className="text-sm text-destructive">
						{problem}
					</p>
				) : null}
				<div className="flex flex-wrap gap-2">
					<Button type="submit" disabled={busy || !reply.trim()}>
						<CheckIcon />
						Close the case
					</Button>
					<Button type="button" variant="outline" disabled={busy} onClick={() => setSending(true)}>
						<ForwardIcon />
						Send to Unicorn Email
					</Button>
				</div>
				<p className="text-xs text-muted-foreground">
					{left === 0
						? 'If nobody closes it today, it goes to Unicorn Email by itself.'
						: `If nobody closes it in ${plural(left, 'day')}, it goes to Unicorn Email by itself.`}
				</p>
			</form>
			<Dialog open={sending} onOpenChange={setSending}>
				<DialogContent className="sm:max-w-md">
					<EscalateForm item={item} onSettled={onSettled} onClose={() => setSending(false)} />
				</DialogContent>
			</Dialog>
		</>
	);
}

function EscalateForm({
	item,
	onSettled,
	onClose
}: {
	item: Case;
	onSettled: () => void;
	onClose: () => void;
}) {
	const escalate = useMutation(api.moderation.escalate);
	const [message, setMessage] = useState('');
	const [busy, setBusy] = useState(false);
	const [problem, setProblem] = useState<string | null>(null);
	const send = async () => {
		setBusy(true);
		setProblem(null);
		onSettled();
		try {
			await escalate({ caseId: item._id, message });
			onClose();
		} catch (error) {
			setProblem(problemWith(error));
			setBusy(false);
		}
	};
	return (
		<>
			<DialogHeader>
				<DialogTitle>Send it to Unicorn Email?</DialogTitle>
				<DialogDescription>
					“{item.title}”. Unicorn Email decides whether it stays up. You can’t take the case back.
				</DialogDescription>
			</DialogHeader>
			<div className="grid gap-2">
				<Label htmlFor="escalate-message">What should they know?</Label>
				<Textarea
					id="escalate-message"
					rows={3}
					maxLength={maxCaseReplyLength}
					value={message}
					onChange={(event) => setMessage(event.target.value)}
				/>
			</div>
			{problem ? (
				<p role="alert" className="text-sm text-destructive">
					{problem}
				</p>
			) : null}
			<DialogFooter>
				<Button variant="outline" onClick={onClose}>
					Cancel
				</Button>
				<Button disabled={busy || !message.trim()} onClick={send}>
					Send
				</Button>
			</DialogFooter>
		</>
	);
}
