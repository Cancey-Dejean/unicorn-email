// Finding users without reading all of them (issue 80). `admin.users` used to read every user and
// match the search as a substring, which Convex refuses past its read limits (16,384 documents).
// Each user now carries `searchText`, their name and email lowercased and split into words, and
// a search index over it. A search matches users who have a word starting with each search word.
import type { Doc } from '../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../_generated/server';

/** Lowercase words, split on anything that isn't a letter or a digit. */
export function searchWords(text: string) {
	return text
		.toLowerCase()
		.split(/[^\p{L}\p{N}]+/u)
		.filter((word) => word.length > 0);
}

/** The `searchText` for a name and email; undefined when there's neither. */
export function userSearchText(name?: string, email?: string) {
	const words = [...searchWords(name ?? ''), ...searchWords(email ?? '')];
	return words.length > 0 ? words.join(' ') : undefined;
}

/** True when every search word starts a word of the user's name or email. */
export function matchesSearch(user: Pick<Doc<'users'>, 'searchText'>, words: string[]) {
	const own = (user.searchText ?? '').split(' ');
	return words.every((word) => own.some((w) => w.startsWith(word)));
}

/** The most users a search returns; narrow it down to find others. */
export const maxUserResults = 100;
/** The most users read from the search index for one search word. Convex allows 1,024. */
export const searchCandidates = 512;
/** Search words looked up in the index; the rest only narrow those results. */
export const maxIndexedWords = 3;

export const displayName = (user: Doc<'users'>) => user.name ?? user.email ?? 'No name';

/**
 * Users whose name or email has a word starting with each search word, by name; everyone when
 * the search is empty. Deleted accounts are left out. At most `maxUserResults`, with `more` when
 * there may be others.
 */
export async function searchUsers(ctx: QueryCtx | MutationCtx, search: string | undefined) {
	const words = searchWords(search ?? '');
	let found: Doc<'users'>[];
	let more: boolean;
	if (words.length === 0) {
		const page = await ctx.db
			.query('users')
			.withIndex('by_deleted_name', (q) => q.eq('deletedAt', undefined))
			.take(maxUserResults + 1);
		more = page.length > maxUserResults;
		found = page.slice(0, maxUserResults);
	} else {
		// Convex prefix-matches a single search word, so the users with a word starting with it
		// include every match. Each word is looked up alone and the fewest candidates win: if
		// that's under `searchCandidates`, it's every match there is.
		let candidates: Doc<'users'>[] | null = null;
		for (const word of [...new Set(words)].slice(0, maxIndexedWords)) {
			const some = await ctx.db
				.query('users')
				.withSearchIndex('search_text', (q) => q.search('searchText', word))
				.take(searchCandidates);
			if (candidates === null || some.length < candidates.length) candidates = some;
			if (some.length < searchCandidates) break;
		}
		const matches = candidates!.filter(
			(user) => user.deletedAt === undefined && matchesSearch(user, words)
		);
		more = matches.length > maxUserResults || candidates!.length === searchCandidates;
		found = matches;
	}
	found.sort((a, b) => displayName(a).localeCompare(displayName(b)));
	return { users: found.slice(0, maxUserResults), more };
}

/** The one user with this email, or null when there's none or more than one. */
export async function soleUserWithEmail(ctx: QueryCtx | MutationCtx, email: string) {
	const matches = await ctx.db
		.query('users')
		.withIndex('by_email', (q) => q.eq('email', email))
		.take(2);
	return matches.length === 1 ? matches[0] : null;
}
