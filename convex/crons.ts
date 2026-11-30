import { cronJobs } from 'convex/server';
import { internal } from './_generated/api';

const crons = cronJobs();

// Fan-out jobs whose chain of batches was lost (issue 49).
crons.interval('resume stalled fan-outs', { minutes: 5 }, internal.fanout.resumeStalled, {});

// Uploads never registered as assets, which no publisher's quota counts (issue 56).
crons.interval('remove orphan uploads', { hours: 24 }, internal.assets.removeOrphanFiles, {});

// Notification digests (issue 71): each subscriber's at 8am where they are.
crons.hourly(
	'queue notification digests',
	{ minuteUTC: 0 },
	internal.notifications.queueDigests,
	{}
);

// Operational rows that no longer do anything (issue 80, docs/retention.md).
crons.daily('retention clean-up', { hourUTC: 4, minuteUTC: 30 }, internal.retention.purge, {});

export default crons;
