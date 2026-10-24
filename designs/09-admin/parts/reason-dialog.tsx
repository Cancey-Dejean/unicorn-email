'use client';

// Confirms a suspension or a takedown. The destructive button stays disabled until a reason is
// chosen; "Other" also needs a note. Shared by every option so the wording is the same.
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
import { reasons } from '@/designs/mock/admin';
import { consequences, type AdminState, type Destructive } from './admin-state';

type Reason = (typeof reasons)[number];
const isReason = (value: unknown): value is Reason => reasons.some((r) => r === value);

export function ReasonDialog({ admin }: { admin: AdminState }) {
	const pending = admin.confirming;
	const pendingKey = pending
		? pending.kind === 'suspend'
			? `suspend-${pending.publisher.publisher.slug}`
			: `remove-${pending.promotion.id}`
		: 'none';
	return (
		<Dialog open={pending !== null} onOpenChange={(open) => !open && admin.askToConfirm(null)}>
			<DialogContent className="sm:max-w-md">
				{/* Keyed so the form starts fresh each time the dialog opens. */}
				{pending ? <ReasonForm key={pendingKey} admin={admin} pending={pending} /> : null}
			</DialogContent>
		</Dialog>
	);
}

function ReasonForm({ admin, pending }: { admin: AdminState; pending: Destructive }) {
	const [reason, setReason] = useState<Reason | null>(null);
	const [note, setNote] = useState('');
	const ready = reason !== null && (reason !== 'Other' || note.trim() !== '');

	return (
		<>
			<DialogHeader>
				<DialogTitle>
					{pending.kind === 'suspend'
						? `Suspend ${pending.publisher.publisher.name}?`
						: `Take down “${pending.promotion.promotion.title}”?`}
				</DialogTitle>
				<DialogDescription>
					{pending.kind === 'remove' ? `From ${pending.promotion.promotion.publisher.name}. ` : ''}
					This is what happens:
				</DialogDescription>
			</DialogHeader>
			<ul className="list-disc space-y-1 ps-5 text-sm">
				{consequences[pending.kind].map((line) => (
					<li key={line}>{line}</li>
				))}
			</ul>
			<div className="grid gap-2">
				<Label htmlFor="reason">Reason</Label>
				<Select value={reason} onValueChange={(value) => isReason(value) && setReason(value)}>
					<SelectTrigger id="reason" className="w-full">
						{reason ?? 'Choose a reason'}
					</SelectTrigger>
					<SelectContent>
						{reasons.map((option) => (
							<SelectItem key={option} value={option}>
								{option}
							</SelectItem>
						))}
					</SelectContent>
				</Select>
			</div>
			<div className="grid gap-2">
				<Label htmlFor="note">Note {reason === 'Other' ? '' : '(optional)'}</Label>
				<Textarea
					id="note"
					value={note}
					onChange={(event) => setNote(event.target.value)}
					rows={2}
					aria-required={reason === 'Other'}
					placeholder="What you saw, for whoever reads the log later"
				/>
			</div>
			<p className="text-xs text-muted-foreground">
				The reason and your name are recorded in the audit log.
			</p>
			<DialogFooter>
				<Button variant="outline" onClick={() => admin.askToConfirm(null)}>
					Cancel
				</Button>
				<Button
					variant="destructive"
					disabled={!ready}
					onClick={() => reason && admin.confirm(reason, note)}
				>
					{pending.kind === 'suspend' ? 'Suspend publisher' : 'Take down'}
				</Button>
			</DialogFooter>
		</>
	);
}
