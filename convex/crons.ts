import { cronJobs } from 'convex/server';
import { internal } from './_generated/api';

const crons = cronJobs();

// Fan-out jobs whose chain of batches was lost (issue 49).
crons.interval('resume stalled fan-outs', { minutes: 5 }, internal.fanout.resumeStalled, {});

// Uploads never registered as assets, which no publisher's quota counts (issue 56).
crons.interval('remove orphan uploads', { hours: 24 }, internal.assets.removeOrphanFiles, {});

export default crons;
