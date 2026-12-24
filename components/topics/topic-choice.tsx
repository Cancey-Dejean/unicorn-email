'use client';

// "What would you like from them?": everything, or only some topics (issue 79, design 33 option
// 1). The same question when following and later in Subscriptions.
import { useId } from 'react';
import { ChoiceCard } from './choice-card';
import { TopicRows, type Topic, type TopicId } from './topic-rows';

export function TopicChoice({
	all,
	onAll,
	topics,
	value,
	onChange
}: {
	all: boolean;
	onAll: (all: boolean) => void;
	topics: Topic[];
	value: TopicId[];
	onChange: (value: TopicId[]) => void;
}) {
	const name = useId();
	return (
		<fieldset className="grid gap-2">
			<legend className="mb-2 text-sm font-medium">What would you like from them?</legend>
			<div className="grid grid-cols-2 gap-2">
				<ChoiceCard
					name={name}
					checked={all}
					onChoose={() => onAll(true)}
					title="Everything"
					hint="All they send"
				/>
				<ChoiceCard
					name={name}
					checked={!all}
					onChoose={() => onAll(false)}
					title="Only some topics"
					hint="You pick which"
				/>
			</div>
			{all ? null : (
				<>
					<TopicRows label="Topics" topics={topics} value={value} onChange={onChange} />
					<p className="text-xs text-muted-foreground">
						What they send to all their followers still reaches you.
					</p>
				</>
			)}
		</fieldset>
	);
}
