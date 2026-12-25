'use client';

// What the three options say about a case, worded once: its state, its history, and the form that
// closes it or sends it to Unicorn Email.
import { CheckIcon, ClockIcon, ForwardIcon, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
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
import { cn } from '@/lib/utils';
import { plural, type CasesState, type ReportCase, type SiteItem } from './cases';

const settled: Record<'closed' | 'escalated', { label: string; icon: LucideIcon }> = {
	closed: { label: 'Closed', icon: CheckIcon },
	escalated: { label: 'With Unicorn Email', icon: ForwardIcon }
};

/** How long is left while it's open, else where it ended up. */
export function CaseBadge({ item, className }: { item: ReportCase; className?: string }) {
	if (item.status === 'open') {
		return (
			<Badge
				variant="outline"
				className={cn(item.daysLeft <= 1 && 'text-amber-700 dark:text-amber-400', className)}
			>
				<ClockIcon />
				{plural(item.daysLeft, 'day')} left
			</Badge>
		);
	}
	const { label, icon: Icon } = settled[item.status];
	return (
		<Badge variant="secondary" className={className}>
			<Icon />
			{label}
		</Badge>
	);
}

export const reasonLine = (item: ReportCase) =>
	item.reasons.map(({ reason, count }) => `${reason} (${count})`).join(', ');

export function CaseReasons({ item }: { item: ReportCase }) {
	return (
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
	);
}

export function CaseHistory({ item }: { item: ReportCase }) {
	return (
		<ol className="grid gap-4 border-s ps-4 text-sm">
			{item.events.map((event) => (
				<li key={`${event.when}-${event.text}`} className="grid gap-1.5">
					<span className="flex flex-wrap justify-between gap-x-3">
						<span>{event.text}</span>
						<span className="text-xs text-muted-foreground">{event.when}</span>
					</span>
					{event.quote ? <Quote>{event.quote}</Quote> : null}
				</li>
			))}
		</ol>
	);
}

export function Quote({ children }: { children: React.ReactNode }) {
	return <blockquote className="rounded-lg bg-muted px-3 py-2 text-sm">{children}</blockquote>;
}

/** Close it with what was done, or send it on. Fixing the promotion first is a link to the editor. */
export function CaseForm({
	item,
	state,
	stacked = false
}: {
	item: ReportCase;
	state: CasesState;
	stacked?: boolean;
}) {
	const [reply, setReply] = useState('');
	const [sending, setSending] = useState(false);
	return (
		<form
			className="grid gap-3"
			onSubmit={(event) => {
				event.preventDefault();
				if (reply.trim()) state.close(item.id, reply.trim());
			}}
		>
			<div className="grid gap-2">
				<Label htmlFor={`reply-${item.id}`}>What did you do about it?</Label>
				<Textarea
					id={`reply-${item.id}`}
					rows={3}
					value={reply}
					onChange={(event) => setReply(event.target.value)}
					placeholder="For example: the price was wrong, and I’ve updated the promotion"
				/>
				<p className="text-xs text-muted-foreground">
					Your team and Unicorn Email can read this. Readers can’t.
				</p>
			</div>
			<div className={cn('flex flex-wrap gap-2', stacked && 'flex-col items-stretch')}>
				<Button type="submit" disabled={!reply.trim()}>
					<CheckIcon />
					Close the case
				</Button>
				<Button type="button" variant="outline" onClick={() => setSending(true)}>
					<ForwardIcon />
					Send to Unicorn Email
				</Button>
			</div>
			<p className="text-xs text-muted-foreground">
				If nobody closes it in {plural(item.daysLeft, 'day')}, it goes to Unicorn Email by itself.
			</p>
			<EscalateDialog
				open={sending}
				onOpenChange={setSending}
				title={item.promotion.title}
				onSend={(message) => state.escalate(item.id, message)}
			/>
		</form>
	);
}

function EscalateDialog({
	open,
	onOpenChange,
	title,
	onSend
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	title: string;
	onSend: (message: string) => void;
}) {
	const [message, setMessage] = useState('');
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-md">
				<DialogHeader>
					<DialogTitle>Send it to Unicorn Email?</DialogTitle>
					<DialogDescription>
						“{title}”. A Site Moderator decides whether it stays up. You can’t take the case back.
					</DialogDescription>
				</DialogHeader>
				<div className="grid gap-2">
					<Label htmlFor="escalate-message">What should they know?</Label>
					<Textarea
						id="escalate-message"
						rows={3}
						value={message}
						onChange={(event) => setMessage(event.target.value)}
					/>
				</div>
				<DialogFooter>
					<Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
						Cancel
					</Button>
					<Button
						type="button"
						disabled={!message.trim()}
						onClick={() => {
							onOpenChange(false);
							onSend(message.trim());
						}}
					>
						Send
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

/** Why a site item is here, what readers wrote, and what its brand already said. */
export function SiteReasons({ item }: { item: SiteItem }) {
	return (
		<dl className="grid gap-4 text-sm [&_dt]:mb-1 [&_dt]:text-xs [&_dt]:font-medium [&_dt]:text-muted-foreground">
			<div>
				<dt>Why it’s here</dt>
				{item.why.map((line) => (
					<dd key={line}>{line}</dd>
				))}
				{item.fromBrand ? <dd>{item.fromBrand.why}</dd> : null}
			</div>
			{item.fromBrand?.quote ? (
				<div>
					<dt>What the brand wrote · {item.fromBrand.by}</dt>
					<dd>
						<Quote>{item.fromBrand.quote}</Quote>
					</dd>
				</div>
			) : null}
			{item.notes ? (
				<div>
					<dt>What readers wrote · only Unicorn Email sees this</dt>
					{item.notes.map((note) => (
						<dd key={note} className="mb-2 last:mb-0">
							<Quote>{note}</Quote>
						</dd>
					))}
				</div>
			) : null}
		</dl>
	);
}

export function AllClear({ children }: { children: React.ReactNode }) {
	return (
		<div className="grid flex-1 place-content-center justify-items-center gap-2 p-8 text-center">
			<CheckIcon className="size-6 text-muted-foreground" />
			<p className="font-medium">Nothing waiting</p>
			<p className="max-w-xs text-sm text-muted-foreground">{children}</p>
		</div>
	);
}
