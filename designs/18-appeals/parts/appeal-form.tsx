'use client';

// The appeal itself, the same in every option: one message, once per decision.
import { SendIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { maxAppealLength, type Appeal } from './appeals';

export function AppealForm({ appeal, id = 'appeal' }: { appeal: Appeal; id?: string }) {
	const { message, setMessage } = appeal;
	const tooLong = message.length > maxAppealLength;
	return (
		<form
			className="grid gap-2"
			onSubmit={(event) => {
				event.preventDefault();
				if (message.trim() && !tooLong) appeal.send();
			}}
		>
			<Label htmlFor={id}>Why should we look again?</Label>
			<Textarea
				id={id}
				rows={4}
				placeholder="What did the decision get wrong? Links or details help."
				value={message}
				onChange={(event) => setMessage(event.target.value)}
				aria-describedby={`${id}-hint`}
			/>
			<p id={`${id}-hint`} className="flex justify-between gap-3 text-xs text-muted-foreground">
				<span>You can appeal once. An admin who didn’t make the decision reads it.</span>
				<span className={tooLong ? 'text-destructive' : 'tabular-nums'}>
					{message.length}/{maxAppealLength}
				</span>
			</p>
			<Button type="submit" className="justify-self-start" disabled={!message.trim() || tooLong}>
				<SendIcon />
				Send appeal
			</Button>
		</form>
	);
}
