// Mock numbers shared by the three segment options (issue 79). A segment is only ever what
// subscribers said themselves: nothing here comes from opens, clicks or anything else they did.
// Publishers see totals, and a total under ten people is never shown as a number.
import { formatCount, studioPublisher } from '@/designs/mock/studio';

export const publisher = studioPublisher;
export const everyone = publisher.followers;

/** As on the analytics screens: a smaller group could point at a person. */
export const minimumGroup = 10;

export type Choice = { id: string; name: string; says: string; count: number };

export const countLabel = (count: number) =>
	count < minimumGroup ? `Fewer than ${minimumGroup}` : formatCount(count);

/** About how many of `answered` people picked at least one of `choices`; people pick several. */
export function anyOf(choices: Choice[], answered: number) {
	const none = choices.reduce((left, choice) => left * (1 - choice.count / answered), 1);
	return Math.round(answered * (1 - none));
}

/** Adds or removes `id`, keeping the rest. */
export const toggled = (ids: string[], id: string) =>
	ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id];

/** "Dining", "Dining and Storage", "Dining, Storage and Sales". */
export const listed = (names: string[]) =>
	names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
