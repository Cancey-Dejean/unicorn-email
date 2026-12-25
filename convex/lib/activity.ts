// The Activity page's filters and sizes. Client-safe: no server imports.
import { v, type Infer } from 'convex/values';

export const activityFilter = v.union(
	v.literal('all'),
	/** What the caller did. */
	v.literal('yours'),
	v.literal('promotions'),
	v.literal('team'),
	/** What Unicorn Email decided, and what was asked of it. */
	v.literal('decisions')
);
export type ActivityFilter = Infer<typeof activityFilter>;

/** Lines shown at first, and added by Show more. */
export const activityStep = 30;
/** The most lines shown. */
export const maxActivity = 300;
