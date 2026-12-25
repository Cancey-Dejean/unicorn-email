/**
 * Replaces `before` with `after` in an editor, changing only the part between what they start and
 * end with in common. `move` says where a cursor in `before` belongs in `after`: beside the same
 * text where that is kept, at the end if it was at the end, and otherwise as near as it can be.
 */
export function textReplacement(before: string, after: string) {
	const shorter = Math.min(before.length, after.length);
	let start = 0;
	while (start < shorter && before[start] === after[start]) start++;
	let end = 0;
	while (
		end < shorter - start &&
		before[before.length - 1 - end] === after[after.length - 1 - end]
	) {
		end++;
	}
	const keptFrom = before.length - end;
	return {
		changes: { from: start, to: keptFrom, insert: after.slice(start, after.length - end) },
		move: (at: number) =>
			at >= keptFrom && at > start
				? at + after.length - before.length
				: Math.min(at, after.length - end)
	};
}
