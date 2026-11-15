// Where an appeal stands, said the same way in every option once it's sent.
import { CircleCheckIcon, HourglassIcon, ScaleIcon } from 'lucide-react';
import { sampleMessage, upheldReply, type Appeal } from './appeals';

export function AppealOutcome({ appeal }: { appeal: Appeal }) {
	const { status, notice, message } = appeal;
	if (status === 'none') return null;
	const sent = message.trim() || sampleMessage;
	return (
		<div className="grid gap-3 text-sm">
			{status === 'waiting' ? (
				<p className="flex gap-2">
					<HourglassIcon className="mt-0.5 size-4 shrink-0 text-amber-700 dark:text-amber-400" />
					<span>
						Appeal sent Nov 13. An admin usually decides within two days; you’ll see it here.
					</span>
				</p>
			) : status === 'upheld' ? (
				<div className="flex gap-2">
					<ScaleIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
					<div className="grid gap-1">
						<p className="font-medium">The decision stands (Nov 14)</p>
						<p className="text-muted-foreground">{upheldReply}</p>
					</div>
				</div>
			) : (
				<p className="flex gap-2">
					<CircleCheckIcon className="mt-0.5 size-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
					<span>
						{notice.kind === 'takedown'
							? 'Reversed on Nov 14: the promotion is back in inboxes and on your brand page.'
							: 'Reversed on Nov 14: you can publish again.'}
					</span>
				</p>
			)}
			<blockquote className="border-s-2 ps-3 text-muted-foreground">
				<p className="text-xs font-medium">Your appeal</p>
				<p>{sent}</p>
			</blockquote>
		</div>
	);
}
