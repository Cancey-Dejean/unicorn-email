'use client';

// Confirms a destructive admin action, from the chosen design (09): it says what happens, and
// the button stays disabled until a reason is chosen; "Other" also needs a note. Suspending a
// publisher uses it now; taking down a promotion will too (issue 54).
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
import {
	adminReasons,
	isAdminReason,
	maxAdminNoteLength,
	type AdminReason
} from '@/convex/lib/adminReasons';

export type Confirmation = {
	/** Tells one confirmation from the next, so the form starts fresh each time. */
	key: string;
	title: string;
	/** A line before the consequences, ending in "This is what happens:". */
	description: string;
	consequences: string[];
	confirmLabel: string;
	confirm: (reason: AdminReason, note: string) => Promise<unknown>;
};

export function ReasonDialog({
	confirmation,
	onClose
}: {
	confirmation: Confirmation | null;
	onClose: () => void;
}) {
	return (
		<Dialog open={confirmation !== null} onOpenChange={(open) => !open && onClose()}>
			<DialogContent className="sm:max-w-md">
				{confirmation ? (
					<ReasonForm key={confirmation.key} confirmation={confirmation} onClose={onClose} />
				) : null}
			</DialogContent>
		</Dialog>
	);
}

function ReasonForm({
	confirmation,
	onClose
}: {
	confirmation: Confirmation;
	onClose: () => void;
}) {
	const [reason, setReason] = useState<AdminReason | null>(null);
	const [note, setNote] = useState('');
	const [busy, setBusy] = useState(false);
	const [failed, setFailed] = useState(false);
	const ready = reason !== null && (reason !== 'Other' || note.trim() !== '');

	const confirm = async () => {
		if (reason === null) return;
		setBusy(true);
		setFailed(false);
		try {
			await confirmation.confirm(reason, note);
			onClose();
		} catch {
			setFailed(true);
			setBusy(false);
		}
	};

	return (
		<>
			<DialogHeader>
				<DialogTitle>{confirmation.title}</DialogTitle>
				<DialogDescription>{confirmation.description}</DialogDescription>
			</DialogHeader>
			<ul className="list-disc space-y-1 ps-5 text-sm">
				{confirmation.consequences.map((line) => (
					<li key={line}>{line}</li>
				))}
			</ul>
			<div className="grid gap-2">
				<Label htmlFor="reason">Reason</Label>
				<Select value={reason} onValueChange={(value) => isAdminReason(value) && setReason(value)}>
					<SelectTrigger id="reason" className="w-full">
						{reason ?? 'Choose a reason'}
					</SelectTrigger>
					<SelectContent>
						{adminReasons.map((option) => (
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
					maxLength={maxAdminNoteLength}
					aria-required={reason === 'Other'}
					placeholder="What you saw, for whoever reads the log later"
				/>
			</div>
			<p className="text-xs text-muted-foreground">
				The reason and your name are recorded in the audit log.
			</p>
			{failed ? (
				<p role="alert" className="text-sm text-destructive">
					That didn’t go through. It may have been done already; check and try again.
				</p>
			) : null}
			<DialogFooter>
				<Button variant="outline" onClick={onClose}>
					Cancel
				</Button>
				<Button variant="destructive" disabled={!ready || busy} onClick={confirm}>
					{confirmation.confirmLabel}
				</Button>
			</DialogFooter>
		</>
	);
}
