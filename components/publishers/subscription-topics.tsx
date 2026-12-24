'use client';

// A followed brand's topics in Subscriptions (issue 79, design 33 option 1): a button that says
// what the subscriber gets, and under the row, opened by it, the same question as when following.
import { ChevronDownIcon } from 'lucide-react';
import { useState } from 'react';
import { TopicChoice } from '@/components/topics/topic-choice';
import type { Topic, TopicId } from '@/components/topics/topic-rows';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function TopicsButton({
	name,
	topics,
	chosen,
	open,
	panelId,
	onToggle
}: {
	/** The brand's. */
	name: string;
	topics: Topic[];
	/** The topics they asked for; absent for everything. */
	chosen: TopicId[] | undefined;
	open: boolean;
	panelId: string;
	onToggle: () => void;
}) {
	return (
		<Button
			size="sm"
			variant="outline"
			aria-expanded={open}
			aria-controls={open ? panelId : undefined}
			onClick={onToggle}
		>
			<span className="sr-only">Topics from {name}: </span>
			{chosen === undefined
				? 'Everything'
				: `${chosen.length} of ${topics.length} ${topics.length === 1 ? 'topic' : 'topics'}`}
			<ChevronDownIcon className={cn('motion-safe:transition-transform', open && 'rotate-180')} />
		</Button>
	);
}

export function TopicsPanel({
	topics,
	chosen,
	onSave
}: {
	topics: Topic[];
	chosen: TopicId[] | undefined;
	/** Saves the choice, null for everything. Rejects when it was refused. */
	onSave: (topics: TopicId[] | null) => Promise<unknown>;
}) {
	/** Chose "Only some topics" but has not ticked one yet, so nothing is saved. */
	const [picking, setPicking] = useState(false);
	const [failed, setFailed] = useState(false);
	const all = chosen === undefined && !picking;

	const save = (next: TopicId[] | null) => {
		setPicking(false);
		setFailed(false);
		onSave(next).catch(() => setFailed(true));
	};

	return (
		<>
			<TopicChoice
				all={all}
				onAll={(everything) => {
					if (!everything) setPicking(true);
					else if (chosen === undefined) setPicking(false);
					else save(null);
				}}
				topics={topics}
				value={chosen ?? []}
				// Unticking the last one would mean nothing at all; that's Unfollow.
				onChange={(next) => next.length > 0 && save(next)}
			/>
			{failed ? (
				<p role="alert" className="mt-2 text-xs text-destructive">
					Couldn’t save that. They may have just changed their topics. Try again.
				</p>
			) : null}
			<p className="mt-2 text-xs text-muted-foreground">
				{chosen === undefined && picking
					? 'Pick at least one topic. Until you do, you get everything.'
					: chosen?.length === 0
						? 'They no longer list the topics you chose. Pick others, or choose Everything.'
						: 'Saved as you choose. For nothing at all, unfollow instead.'}
			</p>
		</>
	);
}
