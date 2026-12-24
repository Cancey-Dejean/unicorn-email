'use client';

// Topics as rows with a checkbox (issue 79, design 33 option 1); the whole row is the target. A
// subscriber sees what each covers; a publisher sees how many chose it, never an exact number
// under ten.
import { useId } from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import type { Id } from '@/convex/_generated/dataModel';
import { minimumCohort } from '@/convex/lib/analytics';
import { formatCount } from '@/lib/studio';

export type TopicId = Id<'topics'>;
export type Topic = {
	_id: TopicId;
	name: string;
	says: string;
	/** For publishers: how many chose it, or null under ten. */
	count?: number | null;
};

/** A count as the server sends it: null means too few to say. */
export const countLabel = (count: number | null) =>
	count === null ? `Fewer than ${minimumCohort}` : formatCount(count);

export function TopicRows({
	label,
	topics,
	value,
	onChange
}: {
	label: string;
	topics: Topic[];
	value: TopicId[];
	onChange: (value: TopicId[]) => void;
}) {
	const id = useId();
	return (
		<ul aria-label={label} className="divide-y rounded-lg border">
			{topics.map((topic) => (
				<li key={topic._id}>
					<label
						htmlFor={`${id}-${topic._id}`}
						className="flex cursor-pointer items-start gap-3 p-3 text-sm hover:bg-accent/40"
					>
						<Checkbox
							id={`${id}-${topic._id}`}
							className="mt-0.5"
							checked={value.includes(topic._id)}
							onCheckedChange={(checked) =>
								onChange(
									checked ? [...value, topic._id] : value.filter((other) => other !== topic._id)
								)
							}
						/>
						<span className="min-w-0 flex-1">
							<span className="block font-medium break-words">{topic.name}</span>
							{topic.count === undefined ? (
								<span className="block break-words text-muted-foreground">{topic.says}</span>
							) : null}
						</span>
						{topic.count === undefined ? null : (
							<span className="text-xs leading-5 text-muted-foreground tabular-nums">
								{countLabel(topic.count)}
							</span>
						)}
					</label>
				</li>
			))}
		</ul>
	);
}
