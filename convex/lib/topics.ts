// Topics (issue 79, design 33 option 1): what a publisher says it writes about, which its
// followers can ask for only some of. The choice is always the follower's own: nothing here comes
// from opens, clicks or anything else they did. Client-safe: no server imports.
import type { Id } from '../_generated/dataModel';
import { minimumCohort } from './analytics';

/** The most topics a publisher lists at once. */
export const maxTopics = 8;
/** Longest topic name. */
export const maxTopicName = 40;
/** Longest "What it covers". */
export const maxTopicSays = 80;

/** Topics a follower chose, or a send is about. Undefined is everything, or everyone. */
type Chosen = Id<'topics'>[] | undefined;

/**
 * Whether a follower who chose `chosen` gets a send about `about`: one to everyone reaches every
 * follower, and someone who never chose gets everything.
 */
export const wants = (chosen: Chosen, about: Chosen) =>
	about === undefined || chosen === undefined || chosen.some((id) => about.includes(id));

/**
 * A total that depends on topics, as a publisher may see it: rounded down to a ten, or null under
 * `minimumCohort`. Exact, two totals side by side would tell how many are in a group too small
 * to show, such as "7,306" beside "7,300 who get everything".
 */
export const roundedCount = (n: number) => (n >= minimumCohort ? Math.floor(n / 10) * 10 : null);

/** A campaign's audience or deliveries, for its publisher: rounded when it was sent by topic. */
export const publisherCount = (campaign: { topics?: Id<'topics'>[] }, n: number) =>
	campaign.topics === undefined ? n : Math.floor(n / 10) * 10;

/** "Dining", "Dining and Storage", "Dining, Storage and Sales". */
export const listed = (names: string[]) =>
	names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
