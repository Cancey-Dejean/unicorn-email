'use client';

// A brand's Activity: what its team did and what Unicorn Email decided, newest first and by day.
// It follows the brand picked in the sidebar's switcher.
import { useQuery } from 'convex/react';
import { ActivityIcon } from 'lucide-react';
import { useState } from 'react';
import { StateMessage } from '@/components/inbox/states';
import { useStudioPublisher } from '@/components/studio/lists/use-studio-publisher';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { api } from '@/convex/_generated/api';
import type { Id } from '@/convex/_generated/dataModel';
import { activityStep, maxActivity, type ActivityFilter } from '@/convex/lib/activity';
import { type ActivityEntry, ActivityLine } from './activity-line';

const filters: { value: ActivityFilter; label: string; empty: string }[] = [
	{ value: 'all', label: 'All', empty: 'What your team does will show here.' },
	{ value: 'yours', label: 'Yours', empty: 'What you do for this brand will show here.' },
	{
		value: 'promotions',
		label: 'Promotions',
		empty: 'Promotions your team starts and sends will show here.'
	},
	{ value: 'team', label: 'Team', empty: 'People joining and changing roles will show here.' },
	{
		value: 'decisions',
		label: 'Decisions',
		empty: 'What Unicorn Email decides about your brand will show here.'
	}
];

const weekday = new Intl.DateTimeFormat('en-US', {
	weekday: 'long',
	month: 'long',
	day: 'numeric'
});
const withYear = new Intl.DateTimeFormat('en-US', {
	month: 'long',
	day: 'numeric',
	year: 'numeric'
});

function dayName(at: number) {
	const date = new Date(at);
	const today = new Date();
	const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
	if (date.toDateString() === today.toDateString()) return 'Today';
	if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
	return (date.getFullYear() === today.getFullYear() ? weekday : withYear).format(date);
}

/** The lines under the day each happened, keeping their order. */
function byDay(lines: ActivityEntry[]) {
	const days: { day: string; lines: ActivityEntry[] }[] = [];
	for (const entry of lines) {
		const day = dayName(entry.at);
		const last = days.at(-1);
		if (last?.day === day) last.lines.push(entry);
		else days.push({ day, lines: [entry] });
	}
	return days;
}

function Loading() {
	return (
		<div className="grid gap-3" aria-busy="true">
			<Skeleton className="h-5 w-32" />
			<Skeleton className="h-64 rounded-lg" />
		</div>
	);
}

function Feed({
	publisherId,
	show,
	empty
}: {
	publisherId: Id<'publishers'>;
	show: ActivityFilter;
	empty: string;
}) {
	const [limit, setLimit] = useState(activityStep);
	const latest = useQuery(api.activity.list, { publisherId, show, limit });
	// Show more asks again for a longer list; the shorter one stays until it's here.
	const [kept, setKept] = useState(latest);
	if (latest && latest !== kept) setKept(latest);
	const result = latest ?? kept;

	if (!result) return <Loading />;
	if (!result.lines.length) {
		return (
			<StateMessage words={{ icon: ActivityIcon, title: 'Nothing yet', description: empty }} />
		);
	}
	return (
		<div className="grid gap-6">
			{byDay(result.lines).map(({ day, lines }) => (
				<section key={day}>
					<h2 className="font-medium">{day}</h2>
					<ul className="mt-2 divide-y rounded-lg border">
						{lines.map((entry) => (
							<ActivityLine key={entry.key} entry={entry} />
						))}
					</ul>
				</section>
			))}
			{result.more ? (
				<Button
					variant="outline"
					className="justify-self-center"
					disabled={!latest}
					onClick={() => setLimit((n) => Math.min(n + activityStep, maxActivity))}
				>
					Show more
				</Button>
			) : result.lines.length === maxActivity ? (
				<p className="text-center text-sm text-muted-foreground">
					These are the latest {maxActivity}.
				</p>
			) : null}
		</div>
	);
}

export function ActivityPage() {
	const publisher = useStudioPublisher();
	const [show, setShow] = useState<ActivityFilter>('all');
	return (
		<div className="mx-auto grid max-w-3xl gap-4 p-4 lg:p-8">
			<p className="text-sm text-muted-foreground">
				{publisher ? `What’s happened at ${publisher.name}, newest first.` : ' '}
			</p>
			<Tabs
				value={show}
				onValueChange={(value) => setShow(value as ActivityFilter)}
				className="gap-6"
			>
				<TabsList aria-label="Show">
					{filters.map((filter) => (
						<TabsTrigger
							key={filter.value}
							value={filter.value}
							className="max-sm:px-1.5 max-sm:text-xs"
						>
							{filter.label}
						</TabsTrigger>
					))}
				</TabsList>
				{filters.map((filter) => (
					<TabsContent key={filter.value} value={filter.value}>
						{publisher ? (
							<Feed
								key={publisher._id}
								publisherId={publisher._id}
								show={filter.value}
								empty={filter.empty}
							/>
						) : (
							<Loading />
						)}
					</TabsContent>
				))}
			</Tabs>
		</div>
	);
}
