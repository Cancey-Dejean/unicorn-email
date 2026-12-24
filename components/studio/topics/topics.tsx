'use client';

// The studio's Topics page (issue 79, design 33 option 1): what the publisher writes about, which
// followers can ask for only some of, with how many chose each. Totals only, and none under ten.
import { useMutation, useQuery } from 'convex/react';
import { ConvexError } from 'convex/values';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/convex/_generated/api';
import { rateLimitRefusal } from '@/lib/rate-limits';
import { useStudioPublisher } from '../lists/use-studio-publisher';
import { TopicsEditor } from './topics-editor';

const errors: Record<string, string> = {
	NAME_TAKEN: 'You already have a topic with that name.',
	TOO_MANY: 'You already have eight topics. Remove one first.',
	NOT_FOUND: 'Someone on your team removed that topic.'
};

/** Resolves to null once done, or to what to say when it was refused. */
const outcome = (action: Promise<unknown>) =>
	action.then(
		() => null,
		(error: unknown) =>
			rateLimitRefusal(error) ||
			(error instanceof ConvexError && errors[(error.data as { code?: string }).code ?? '']) ||
			'Something went wrong. Try again.'
	);

export function Topics() {
	const publisher = useStudioPublisher();
	const info = useQuery(api.topics.list, publisher ? { publisherId: publisher._id } : 'skip');
	const add = useMutation(api.topics.add);
	const edit = useMutation(api.topics.edit);
	const remove = useMutation(api.topics.remove);

	if (!publisher || !info) {
		return (
			<div className="mx-auto grid max-w-3xl gap-4 p-4 md:p-6" aria-busy="true">
				<Skeleton className="h-7 w-48" />
				<Skeleton className="h-9" />
				<Skeleton className="h-40" />
			</div>
		);
	}
	return (
		<TopicsEditor
			key={publisher._id}
			info={info}
			onAdd={(words) => outcome(add({ publisherId: publisher._id, ...words }))}
			onEdit={(topicId, words) => outcome(edit({ topicId, ...words }))}
			onRemove={(topicId) => outcome(remove({ topicId }))}
		/>
	);
}
