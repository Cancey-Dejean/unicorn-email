'use client';

// The Plan page's data (issue 78): usage from the server, which checks every change again.
import { useMutation, useQuery } from 'convex/react';
import { ConvexError } from 'convex/values';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/convex/_generated/api';
import { useStudioPublisher } from '../lists/use-studio-publisher';
import { PlanView } from './plan-view';

const errors: Record<string, string> = {
	TOO_SMALL: 'That plan has become too small for what you have now. Nothing changed.',
	NOT_SMALLER: 'Your plan changed meanwhile. Close this and look again.',
	NOT_AVAILABLE: 'Plans were switched off meanwhile. Nothing changed.',
	FORBIDDEN: 'Only the owner can change the plan.'
};

const outcome = (action: Promise<unknown>) =>
	action.then(
		() => null,
		(error: unknown) =>
			(error instanceof ConvexError && errors[(error.data as { code?: string }).code ?? '']) ||
			'Something went wrong. Try again.'
	);

export function PlanPage() {
	const publisher = useStudioPublisher();
	const usage = useQuery(api.plans.usage, publisher ? { publisherId: publisher._id } : 'skip');
	const moveDown = useMutation(api.plans.moveDown);
	const stay = useMutation(api.plans.stay);

	if (!publisher || usage === undefined) {
		return (
			<div className="mx-auto grid max-w-5xl gap-4 p-4 lg:p-6" aria-busy="true">
				<Skeleton className="h-7 w-48" />
				<Skeleton className="h-32" />
				<Skeleton className="h-64" />
			</div>
		);
	}
	// Plans are switched off, so nothing links here either.
	if (usage === null) {
		return (
			<p className="p-6 text-center text-sm text-muted-foreground">
				There are no plans yet. Nothing you do in the studio is limited by one.
			</p>
		);
	}
	const { _id: publisherId } = publisher;
	return (
		<PlanView
			key={publisherId}
			usage={usage}
			onMoveDown={(plan) => outcome(moveDown({ publisherId, plan }))}
			onStay={() => outcome(stay({ publisherId }))}
		/>
	);
}
