'use client';

// A subscriber reports a promotion, to its publisher first when it's something the publisher can
// put right (design 38), else to Unicorn Email, in the shape of the admin's reason
// dialog (issue 54; the owner's choice, noted under design 09): a reason from a list and an
// optional note. The publisher never learns who reported it, or what they wrote.
import { useMutation } from 'convex/react';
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
import { api } from '@/convex/_generated/api';
import type { Id } from '@/convex/_generated/dataModel';
import { isMinorReason } from '@/convex/lib/reportRouting';
import { rateLimitRefusal } from '@/lib/rate-limits';
import {
	isReportReason,
	maxReportNoteLength,
	reportReasons,
	type ReportReason
} from '@/convex/lib/adminReasons';

export function ReportDialog({
	open,
	deliveryId,
	publisher,
	onClose
}: {
	open: boolean;
	deliveryId: Id<'inboxDeliveries'>;
	publisher: string;
	onClose: () => void;
}) {
	return (
		<Dialog open={open} onOpenChange={(next) => !next && onClose()}>
			<DialogContent className="sm:max-w-md">
				{open ? (
					<ReportForm deliveryId={deliveryId} publisher={publisher} onClose={onClose} />
				) : null}
			</DialogContent>
		</Dialog>
	);
}

function ReportForm({
	deliveryId,
	publisher,
	onClose
}: {
	deliveryId: Id<'inboxDeliveries'>;
	publisher: string;
	onClose: () => void;
}) {
	const report = useMutation(api.inbox.report);
	const [reason, setReason] = useState<ReportReason | null>(null);
	const [note, setNote] = useState('');
	const [busy, setBusy] = useState(false);
	const [failure, setFailure] = useState<string | null>(null);

	const send = async () => {
		if (reason === null) return;
		setBusy(true);
		setFailure(null);
		try {
			await report({ deliveryId, reason, note });
			onClose();
		} catch (error) {
			setFailure(rateLimitRefusal(error) ?? 'That didn’t go through. Try again.');
			setBusy(false);
		}
	};

	return (
		<>
			<DialogHeader>
				<DialogTitle>Report this promotion?</DialogTitle>
				<DialogDescription>
					{reason && isMinorReason(reason)
						? `${publisher} may be asked to put it right. They see the reason, never who you are or your note.`
						: `Unicorn Email will look at it. ${publisher} won’t see who reported it.`}
				</DialogDescription>
			</DialogHeader>
			<div className="grid gap-2">
				<Label htmlFor="report-reason">Reason</Label>
				<Select value={reason} onValueChange={(value) => isReportReason(value) && setReason(value)}>
					<SelectTrigger id="report-reason" className="w-full">
						{reason ?? 'Choose a reason'}
					</SelectTrigger>
					<SelectContent>
						{reportReasons.map((option) => (
							<SelectItem key={option} value={option}>
								{option}
							</SelectItem>
						))}
					</SelectContent>
				</Select>
			</div>
			<div className="grid gap-2">
				<Label htmlFor="report-note">Note (optional)</Label>
				<Textarea
					id="report-note"
					value={note}
					onChange={(event) => setNote(event.target.value)}
					rows={2}
					maxLength={maxReportNoteLength}
				/>
			</div>
			{failure ? (
				<p role="alert" className="text-sm text-destructive">
					{failure}
				</p>
			) : null}
			<DialogFooter>
				<Button variant="outline" onClick={onClose}>
					Cancel
				</Button>
				<Button variant="destructive" disabled={reason === null || busy} onClick={send}>
					Report
				</Button>
			</DialogFooter>
		</>
	);
}
