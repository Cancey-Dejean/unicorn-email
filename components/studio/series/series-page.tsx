'use client';

// The studio's Series page (issue 79, design 35 option 2). The one open is in the URL, so the
// editor's Back returns to it.
import { useMutation, useQuery } from 'convex/react';
import { ConvexError } from 'convex/values';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/convex/_generated/api';
import type { Id } from '@/convex/_generated/dataModel';
import { maxSeries } from '@/convex/lib/series';
import { rateLimitRefusal } from '@/lib/rate-limits';
import { seriesHref } from '@/lib/studio';
import { useStudioPublisher } from '../lists/use-studio-publisher';
import { NewSeries } from './new-series';
import { SeriesView } from './series-view';

const errors: Record<string, string> = {
	NAME_TAKEN: 'You already have a series with that name.',
	TOO_MANY: `You already have ${maxSeries} series. Remove one first.`,
	NOT_FOUND: 'Someone on your team removed that. Close this and try again.',
	INVALID: 'Check the name, date and time, then try again.',
	PUBLISHER_INACTIVE:
		'Your publisher can’t start a series while it is suspended or waiting for approval.'
};

const refusalOf = (error: unknown) =>
	rateLimitRefusal(error) ||
	(error instanceof ConvexError && errors[(error.data as { code?: string }).code ?? '']) ||
	'Something went wrong. Try again.';

/** Resolves to null once done, or to what to say when it was refused. */
const outcome = (action: Promise<unknown>) => action.then(() => null, refusalOf);

export function SeriesPage() {
	const publisher = useStudioPublisher();
	const all = useQuery(api.series.list, publisher ? { publisherId: publisher._id } : 'skip');
	const wanted = useSearchParams().get('open');
	const router = useRouter();
	const show = (seriesId: Id<'series'>) => router.replace(seriesHref(seriesId), { scroll: false });
	const open = all?.find((series) => series._id === wanted) ?? all?.[0];
	const earlier = useQuery(api.series.earlier, open ? { seriesId: open._id } : 'skip');
	const [making, setMaking] = useState(false);
	const templates = useQuery(
		api.templates.gallery,
		publisher && making ? { publisherId: publisher._id } : 'skip'
	);
	const create = useMutation(api.series.create);
	const pause = useMutation(api.series.pause);
	const resume = useMutation(api.series.resume);
	const remove = useMutation(api.series.remove);

	if (!publisher || !all) {
		return (
			<div className="mx-auto grid max-w-5xl gap-4 p-4 lg:p-6" aria-busy="true">
				<Skeleton className="h-7 w-48" />
				<Skeleton className="h-40" />
			</div>
		);
	}
	return (
		<>
			<SeriesView
				all={all}
				open={open}
				onOpen={show}
				earlier={earlier}
				onNew={() => setMaking(true)}
				onPause={({ _id, paused }) => outcome((paused ? resume : pause)({ seriesId: _id }))}
				onRemove={({ _id }) => outcome(remove({ seriesId: _id }))}
			/>
			{making ? (
				<NewSeries
					templates={templates ?? []}
					onClose={() => setMaking(false)}
					onCreate={(input) => outcome(create({ publisherId: publisher._id, ...input }).then(show))}
				/>
			) : null}
		</>
	);
}
