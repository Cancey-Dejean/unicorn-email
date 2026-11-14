'use client';

// Rejecting a held send or taking down a live promotion. As with Suspend and Take down today
// (design 09), the button stays disabled until a reason is chosen; "Other" also needs a note.
import { useState } from 'react';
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
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { kindInfo, outcomes, rejectReasons, type QueueState, type RejectReason } from './queue';

const isReason = (value: unknown): value is RejectReason => rejectReasons.some((r) => r === value);

export function RejectDialog({ queue }: { queue: QueueState }) {
	const item = queue.rejecting;
	return (
		<Dialog open={item !== null} onOpenChange={(open) => !open && queue.askToReject(null)}>
			<DialogContent className="sm:max-w-md">
				{item ? <RejectForm key={item.id} queue={queue} /> : null}
			</DialogContent>
		</Dialog>
	);
}

function RejectForm({ queue }: { queue: QueueState }) {
	const item = queue.rejecting!;
	const [reason, setReason] = useState<RejectReason | null>(null);
	const [note, setNote] = useState('');
	const ready = reason !== null && (reason !== 'Other' || note.trim() !== '');
	const action = kindInfo[item.kind].reject;
	return (
		<>
			<DialogHeader>
				<DialogTitle>{item.kind === 'held' ? 'Reject this send?' : 'Take it down?'}</DialogTitle>
				<DialogDescription>
					“{item.promotion.title}” from {item.promotion.publisher.name}.{' '}
					{outcomes[item.kind].reject}
				</DialogDescription>
			</DialogHeader>
			<div className="grid gap-2">
				<Label htmlFor="reject-reason">Reason</Label>
				<Select value={reason} onValueChange={(value) => isReason(value) && setReason(value)}>
					<SelectTrigger id="reject-reason" className="w-full">
						{reason ?? 'Choose a reason'}
					</SelectTrigger>
					<SelectContent>
						{rejectReasons.map((option) => (
							<SelectItem key={option} value={option}>
								{option}
							</SelectItem>
						))}
					</SelectContent>
				</Select>
			</div>
			<div className="grid gap-2">
				<Label htmlFor="reject-note">Note {reason === 'Other' ? '' : '(optional)'}</Label>
				<Textarea
					id="reject-note"
					value={note}
					onChange={(event) => setNote(event.target.value)}
					rows={2}
					aria-required={reason === 'Other'}
					placeholder="What you saw, for whoever reads the log later"
				/>
			</div>
			<p className="text-xs text-muted-foreground">
				The publisher sees the reason, not the note. Both are recorded in the audit log.
			</p>
			<DialogFooter>
				<Button variant="outline" onClick={() => queue.askToReject(null)}>
					Cancel
				</Button>
				<Button
					variant="destructive"
					disabled={!ready}
					onClick={() => reason && queue.reject(reason, note)}
				>
					{action}
				</Button>
			</DialogFooter>
		</>
	);
}
