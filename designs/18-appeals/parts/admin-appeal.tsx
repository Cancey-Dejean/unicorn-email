'use client';

// The admin's side, the same in every option: an appeal is another kind of item in the moderation
// queue (design 15), beside the decision it's about. Uphold keeps the decision, with a reply the
// publisher sees; Reverse restores the promotion or reinstates the publisher. Whoever made the
// decision can't decide its appeal.
import { RotateCcwIcon, ScaleIcon } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { AdminShell } from '@/designs/09-admin/parts/admin-shell';
import { PublisherAvatar } from '@/designs/04-search-subscriptions/parts/publisher-avatar';
import { PromotionFrame } from '@/components/promotion-frame';
import { frameTitle } from '@/designs/mock/data';
import { promotion, publisher, sampleMessage, upheldReply, type Appeal } from './appeals';

export function AdminAppeal({ appeal }: { appeal: Appeal }) {
	const { notice } = appeal;
	const [deciding, setDeciding] = useState<'uphold' | null>(null);
	const [reply, setReply] = useState(upheldReply);
	const decided = appeal.status === 'upheld' || appeal.status === 'reversed';
	return (
		<AdminShell title="Moderation">
			<div className="flex h-full min-h-0 flex-col md:flex-row">
				<aside
					aria-label="Review"
					className="flex shrink-0 flex-col gap-4 border-b p-4 md:w-96 md:overflow-y-auto md:border-e md:border-b-0 md:p-6"
				>
					<p className="text-sm text-muted-foreground">
						<span className="font-medium text-foreground">1</span> of 4 to look at
					</p>
					<Badge
						variant="outline"
						className="gap-1 self-start text-violet-700 dark:text-violet-400"
					>
						<ScaleIcon />
						Appeal
					</Badge>
					<div className="flex items-center gap-3">
						<PublisherAvatar publisher={publisher} className="size-9" />
						<div className="min-w-0">
							<h2 className="font-semibold">{publisher.name} appeals</h2>
							<p className="truncate text-sm text-muted-foreground">
								{notice.kind === 'takedown' ? `Taken down: ${notice.subject}` : 'Suspension'}
							</p>
						</div>
					</div>
					<dl className="grid gap-3 text-sm">
						<div>
							<dt className="text-xs font-medium text-muted-foreground">The decision</dt>
							<dd>
								{notice.reason}, by Priya Nair on {notice.decidedOn}
							</dd>
						</div>
						<div>
							<dt className="text-xs font-medium text-muted-foreground">
								Priya’s note (admins only)
							</dt>
							<dd className="text-muted-foreground">
								Checked the site: code only covers two pieces.
							</dd>
						</div>
						<div>
							<dt className="text-xs font-medium text-muted-foreground">Their appeal</dt>
							<dd>{appeal.message.trim() || sampleMessage}</dd>
						</div>
					</dl>
					{decided ? (
						<output className="rounded-md border p-3 text-sm">
							{appeal.status === 'reversed'
								? notice.kind === 'takedown'
									? 'Reversed: the promotion is back, and the publisher has been told.'
									: 'Reversed: the publisher is reinstated, and has been told.'
								: 'Upheld: the publisher sees your reply.'}
						</output>
					) : deciding === 'uphold' ? (
						<form
							className="grid gap-2"
							onSubmit={(event) => {
								event.preventDefault();
								appeal.setStatus('upheld');
							}}
						>
							<Label htmlFor="uphold-reply">Reply to {publisher.name}</Label>
							<Textarea
								id="uphold-reply"
								rows={3}
								value={reply}
								onChange={(event) => setReply(event.target.value)}
							/>
							<div className="flex gap-2">
								<Button type="submit" disabled={!reply.trim()}>
									Uphold
								</Button>
								<Button type="button" variant="ghost" onClick={() => setDeciding(null)}>
									Back
								</Button>
							</div>
						</form>
					) : (
						<div className="flex flex-wrap gap-2 md:flex-col md:items-stretch">
							<Button onClick={() => setDeciding('uphold')}>
								<ScaleIcon />
								Uphold the decision
							</Button>
							<Button variant="outline" onClick={() => appeal.setStatus('reversed')}>
								<RotateCcwIcon />
								{notice.kind === 'takedown' ? 'Reverse: restore it' : 'Reverse: reinstate them'}
							</Button>
						</div>
					)}
					<p className="text-xs text-muted-foreground">
						Priya made the decision, so another admin decides the appeal. Both are in the audit log.
					</p>
				</aside>
				<section
					aria-label="What was decided"
					className="flex min-h-96 flex-1 flex-col gap-4 bg-muted p-4 text-sm text-muted-foreground md:p-6"
				>
					<div className="max-w-prose rounded-lg border bg-background p-4">
						<p className="font-medium text-foreground">{notice.title}</p>
						<ul className="mt-2 list-disc space-y-1 ps-5">
							{notice.effects.map((line) => (
								<li key={line}>{line}</li>
							))}
						</ul>
					</div>
					{notice.kind === 'takedown' ? (
						<div className="min-h-96 flex-1 overflow-hidden rounded-lg border shadow-xs">
							<PromotionFrame promotion={promotion} title={frameTitle(promotion)} />
						</div>
					) : null}
				</section>
			</div>
		</AdminShell>
	);
}
