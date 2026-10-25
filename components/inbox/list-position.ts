// Where the inbox list was, so coming back from the immersive reader (which replaces the list)
// lands on the same rows with focus on the one that was opened. Kept per tab in
// sessionStorage, for one view (folder and filters) at a time.

export type ListPosition = {
	/** `viewQuery` of the view the position belongs to. */
	query: string;
	scrollTop: number;
	/** How many rows were loaded, so as many load again before scrolling back. */
	loaded: number;
	/** The row that opened a reader, to focus on return. */
	openedId?: string;
};

const key = 'inbox:position';

export function readPosition(query: string): ListPosition | null {
	try {
		const stored = JSON.parse(sessionStorage.getItem(key) ?? 'null') as ListPosition | null;
		return stored?.query === query ? stored : null;
	} catch {
		// No storage (private mode, server render): start at the top.
		return null;
	}
}

export function writePosition(position: ListPosition) {
	try {
		sessionStorage.setItem(key, JSON.stringify(position));
	} catch {
		// Not remembering the position is fine.
	}
}
