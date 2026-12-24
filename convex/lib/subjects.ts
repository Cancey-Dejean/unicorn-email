// A/B subjects (issue 79, design 34 option 1): two subjects tried on part of a send's followers,
// and the one opened more sent to the rest. Only totals of opens are compared; who gets which
// subject is random, never based on anything they did. Client-safe: no server imports.
import { minimumCohort } from './analytics';

/** Fewer people than this on a subject, and chance decides more than the words do. */
export const minimumEach = 100;

/** The part of the followers in a test, both subjects together, in percent. */
export const testShares = { min: 10, max: 50, step: 5, usual: 20 } as const;

/** How long a test may run, in hours, once its copies are out. */
export const testHours = [2, 4, 8, 24] as const;
export const usualTestHours = 4;

/** About how many get each subject. */
export const eachOf = (followers: number, share: number) => Math.floor((followers * share) / 200);

/** The smallest share that puts enough people on each subject, or null when none does. */
export function smallestShare(followers: number) {
	for (let share: number = testShares.min; share <= testShares.max; share += testShares.step) {
		if (eachOf(followers, share) >= minimumEach) return share;
	}
	return null;
}

/** The fewest followers a send can be tested on. */
export const minimumTested = (minimumEach * 200) / testShares.max;

/** Whether two subjects are the same but for case and the spaces around them. */
export const sameSubject = (a: string, b: string) =>
	a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * Which subject someone in the audience tests: 0 for A, 1 for B, or null to wait for the winner.
 * It is a fixed draw from the two IDs, so a batch run again draws the same, and a different one
 * for every send.
 */
export function testGroup(campaignId: string, subscriberId: string, share: number): 0 | 1 | null {
	let hash = 0x811c9dc5;
	for (const char of `${campaignId}:${subscriberId}`) {
		hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193);
	}
	hash = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b);
	hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35);
	const draw = (((hash ^ (hash >>> 16)) >>> 0) / 2 ** 32) * 100;
	return draw < share / 2 ? 0 : draw < share ? 1 : null;
}

/**
 * The subject to send to the rest, and whether it was opened more by a gap that chance alone
 * would make less than one time in twenty (a two-proportion test at 95%). Otherwise it's A.
 */
export function winnerOf(
	delivered: readonly number[],
	opened: readonly number[]
): { chosen: 0 | 1; clear: boolean } {
	const [a, b] = delivered;
	if (Math.min(a, b) < minimumCohort) return { chosen: 0, clear: false };
	const both = (opened[0] + opened[1]) / (a + b);
	const spread = Math.sqrt(both * (1 - both) * (1 / a + 1 / b));
	const gap = opened[1] / b - opened[0] / a;
	const clear = spread > 0 && Math.abs(gap) / spread >= 1.96;
	return { chosen: clear && gap > 0 ? 1 : 0, clear };
}
