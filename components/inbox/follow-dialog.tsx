'use client';

// Confirms a follow or an unfollow, spelling out what the subscriber agrees to, from the chosen
// design (04). Every follow and unfollow in the app goes through it, so consent is always stated
// (PLAN.md, "Consent and privacy"). Following a brand that lists topics also asks for everything or
// only some of them (issue 79, design 33 option 1).
import { useMutation, useQuery } from 'convex/react';
import type { FunctionArgs } from 'convex/server';
import { ConvexError } from 'convex/values';
import { useState } from 'react';
import { TopicChoice } from '@/components/topics/topic-choice';
import type { TopicId } from '@/components/topics/topic-rows';
import { Button } from '@/components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle
} from '@/components/ui/dialog';
import { api } from '@/convex/_generated/api';
import type { Doc, Id } from '@/convex/_generated/dataModel';
import { rateLimitRefusal } from '@/lib/rate-limits';
import { PublisherAvatar } from './publisher-avatar';

/** The consent a subscriber gives by following. Shown wherever a follow happens. */
export const followConsent = (name: string) =>
	`Following lets ${name} deliver promotions to your Unicorn Email inbox. Nothing is sent to your email address unless you turn on email notifications, and they never see who you are. We record when you followed.`;

export const unfollowNote =
	'Unfollowing stops new promotions straight away. Ones you already received stay until you archive or hide them, and you can follow again at any time.';

export type FollowablePublisher = Pick<Doc<'publishers'>, 'name' | 'category' | 'cadence'> & {
	_id: Id<'publishers'>;
};

export type Confirming = {
	publisher: FollowablePublisher;
	action: 'follow' | 'unfollow';
};

/** Added to the consent when the brand lists topics (issue 79). */
const topicsConsent = 'Of topics, they see only how many people chose each.';

export function FollowDialog({
	confirming,
	source,
	onClose
}: {
	/** What to confirm, or null when the dialog is closed. */
	confirming: Confirming | null;
	/** Where a follow from here is recorded as coming from. */
	source: FunctionArgs<typeof api.subscriptions.follow>['source'];
	onClose: () => void;
}) {
	return (
		<Dialog open={confirming !== null} onOpenChange={(open) => !open && onClose()}>
			<DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-md">
				{confirming ? (
					<ConfirmBody
						// Each brand asked about starts from the beginning.
						key={`${confirming.action}-${confirming.publisher._id}`}
						confirming={confirming}
						source={source}
						onClose={onClose}
					/>
				) : null}
			</DialogContent>
		</Dialog>
	);
}

function ConfirmBody({
	confirming: { publisher, action },
	source,
	onClose
}: {
	confirming: Confirming;
	source: FunctionArgs<typeof api.subscriptions.follow>['source'];
	onClose: () => void;
}) {
	const following = action === 'follow';
	const follow = useMutation(api.subscriptions.follow);
	const unfollow = useMutation(api.subscriptions.unfollow);
	const topics = useQuery(api.topics.ofBrand, following ? { publisherId: publisher._id } : 'skip');
	const [all, setAll] = useState(true);
	const [picked, setPicked] = useState<TopicId[]>([]);
	const [pending, setPending] = useState(false);
	const [refusal, setRefusal] = useState<string | null>(null);

	const hasTopics = topics !== undefined && topics.length > 0;
	// One the brand has just removed no longer counts.
	const chosen = (topics ?? []).map((t) => t._id).filter((id) => picked.includes(id));
	const some = hasTopics && !all;
	const empty = some && chosen.length === 0;

	async function confirm() {
		setPending(true);
		setRefusal(null);
		try {
			if (following) {
				await follow({ publisherId: publisher._id, source, ...(some ? { topics: chosen } : {}) });
			} else await unfollow({ publisherId: publisher._id });
			onClose();
		} catch (error) {
			console.error(`Could not ${action}`, error);
			setRefusal(
				error instanceof ConvexError && (error.data as { code?: string }).code === 'TOPICS_CHANGED'
					? 'They just changed their topics. Check your choice and try again.'
					: rateLimitRefusal(error)
			);
		} finally {
			setPending(false);
		}
	}

	return (
		<>
			<DialogHeader>
				<DialogTitle>
					{following ? 'Follow' : 'Unfollow'} {publisher.name}?
				</DialogTitle>
				<DialogDescription>
					{following ? followConsent(publisher.name) : unfollowNote}
					{hasTopics ? ` ${topicsConsent}` : null}
				</DialogDescription>
			</DialogHeader>
			<div className="flex items-center gap-3 rounded-lg border p-3 text-sm">
				<PublisherAvatar name={publisher.name} className="size-10" />
				<div className="min-w-0">
					<p className="truncate font-medium">{publisher.name}</p>
					<p className="text-muted-foreground">
						{[publisher.category, publisher.cadence].filter(Boolean).join(' · ')}
					</p>
				</div>
			</div>
			{hasTopics ? (
				<TopicChoice all={all} onAll={setAll} topics={topics} value={chosen} onChange={setPicked} />
			) : null}
			{empty ? (
				<p id="follow-pick-one" className="text-xs text-muted-foreground">
					Pick at least one topic, or choose Everything.
				</p>
			) : null}
			{following ? <p className="text-xs text-muted-foreground">{unfollowNote}</p> : null}
			{refusal ? (
				<p role="alert" className="text-sm text-destructive">
					{refusal}
				</p>
			) : null}
			{/* In reach however many topics there are to scroll through. */}
			<DialogFooter className="sticky -bottom-6 -mx-6 -mb-6 bg-popover px-6 pt-3 pb-6">
				<Button variant="outline" onClick={onClose}>
					Cancel
				</Button>
				<Button
					variant={following ? 'default' : 'destructive'}
					// Until the topics are known, following would skip the question.
					disabled={pending || empty || (following && topics === undefined)}
					aria-describedby={empty ? 'follow-pick-one' : undefined}
					onClick={() => void confirm()}
				>
					{following ? 'Follow' : 'Unfollow'}
				</Button>
			</DialogFooter>
		</>
	);
}
