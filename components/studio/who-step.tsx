'use client';

// "Who is it for?" (issue 79, design 33 option 1), the Publish panel's step before "When should it
// go out?", for a publisher that lists topics: everyone, or by topic, with the total it reaches.
import { UsersIcon } from 'lucide-react';
import { ChoiceCard } from '@/components/topics/choice-card';
import { TopicRows, countLabel, type Topic, type TopicId } from '@/components/topics/topic-rows';
import { Button } from '@/components/ui/button';
import { minimumCohort } from '@/convex/lib/analytics';
import { listed } from '@/convex/lib/topics';
import { formatCount } from '@/lib/studio';

export function WhoStep({
	topics,
	followers,
	byTopic,
	onByTopic,
	about,
	onAbout,
	reach,
	onContinue
}: {
	topics: Topic[];
	/** Everyone who follows. */
	followers: number;
	byTopic: boolean;
	onByTopic: (byTopic: boolean) => void;
	/** The topics it is about, when by topic. */
	about: TopicId[];
	onAbout: (about: TopicId[]) => void;
	/** What sending by `about` reaches, rounded, null under ten; undefined while counting. */
	reach: { total: number | null; everything: number | null } | undefined;
	onContinue: () => void;
}) {
	const none = byTopic && about.length === 0;
	const why = none
		? 'Pick at least one topic, or choose Everyone.'
		: byTopic && reach?.total === null
			? `A group needs at least ${minimumCohort} people, so nobody can be singled out.`
			: null;
	const names = topics.filter((t) => about.includes(t._id)).map((t) => t.name);
	return (
		<>
			<h2 className="text-base font-semibold">Who is it for?</h2>
			<fieldset className="grid gap-2">
				<legend className="sr-only">Who is it for?</legend>
				<div className="grid grid-cols-2 gap-2">
					<ChoiceCard
						name="publish-who"
						checked={!byTopic}
						onChoose={() => onByTopic(false)}
						title="Everyone"
						hint="All your followers"
					/>
					<ChoiceCard
						name="publish-who"
						checked={byTopic}
						onChoose={() => onByTopic(true)}
						title="By topic"
						hint="What it’s about"
					/>
				</div>
				{byTopic ? (
					<TopicRows label="Topics it’s about" topics={topics} value={about} onChange={onAbout} />
				) : null}
			</fieldset>
			<div className="flex items-start gap-3 border-t pt-4 text-sm">
				<UsersIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
				<p aria-live="polite">
					<span className="font-medium tabular-nums">
						{none
							? 'Nobody yet'
							: !byTopic
								? `${formatCount(followers)} ${followers === 1 ? 'follower' : 'followers'}`
								: reach === undefined
									? 'Counting…'
									: `${reach.total === null ? '' : 'About '}${countLabel(reach.total)} followers`}
					</span>
					<span className="block text-muted-foreground">
						{!byTopic
							? 'Everyone who follows you, whatever topics they chose.'
							: `Those who chose ${listed(names) || 'a topic'}, and ${
									reach?.everything ? `the ${formatCount(reach.everything)} or so` : 'those'
								} who get everything.`}
					</span>
				</p>
			</div>
			<div className="grid gap-2">
				<Button
					disabled={why !== null || (byTopic && reach === undefined)}
					aria-describedby={why ? 'publish-who-why' : undefined}
					onClick={onContinue}
				>
					Continue
				</Button>
				{why ? (
					<p id="publish-who-why" className="text-xs text-muted-foreground">
						{why}
					</p>
				) : null}
			</div>
		</>
	);
}
