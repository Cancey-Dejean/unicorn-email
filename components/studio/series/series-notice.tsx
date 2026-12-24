'use client';

// Above a draft that is a series' next issue (issue 79, design 35): which date it is for, and
// whether it's approved. It takes the place of the publish status line.
import Link from 'next/link';
import { formatCount, seriesHref } from '@/lib/studio';
import type { Publishing } from '../publish-flow';
import { momentLabel } from './labels';

type Issue = NonNullable<Publishing['series']>;

function wordsFor(issue: Issue, latest: Publishing['latest']) {
	const when = momentLabel(issue.at, issue.timeZone);
	if (issue.paused) {
		return { title: `${issue.name} is paused`, text: 'Nothing goes out until it’s resumed.' };
	}
	if (latest?.status === 'scheduled') {
		return {
			title: `Approved for ${when}`,
			text: `Goes to about ${formatCount(latest.audience)} followers. ${
				latest.test ? 'It tests two subjects first. ' : ''
			}Change anything and you’ll be asked to approve it again.`
		};
	}
	if (latest?.status === 'review') {
		return {
			title: `Approved for ${when}, waiting for review`,
			text: 'Unicorn Email checks sends from new publishers before they go out. If that takes longer than its date, it goes out once they’re done. Change anything and you’ll be asked to approve it again.'
		};
	}
	if (latest?.status === 'rejected') {
		return {
			title: `Unicorn Email didn’t let this one through${latest.rejectedReason ? `: ${latest.rejectedReason}` : ''}`,
			text: `Nothing went out. Change it, then approve it again for ${when}.`
		};
	}
	return {
		title: `The next ${issue.name}, for ${when}`,
		text: `${issue.first ? '' : 'Copied from the issue before. '}It goes out only if you approve it.`
	};
}

export function SeriesNotice({ issue, latest }: { issue: Issue; latest: Publishing['latest'] }) {
	const { title, text } = wordsFor(issue, latest);
	return (
		<div className="px-2 pb-2">
			<output className="mx-auto block w-full max-w-3xl rounded-lg border bg-background px-4 py-3 text-sm">
				<span className="block font-medium">{title}</span>
				<span className="block text-muted-foreground">
					{text}{' '}
					{issue.paused ? (
						<Link
							href={seriesHref(issue._id)}
							className="text-foreground underline underline-offset-4"
						>
							Open the series
						</Link>
					) : null}
				</span>
			</output>
		</div>
	);
}
