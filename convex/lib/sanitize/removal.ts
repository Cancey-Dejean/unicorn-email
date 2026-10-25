/**
 * Something the sanitizer took out, and where it was in the designer's source. The prepublish
 * checks (issue 47) show these, so each says what was removed and why in plain words.
 */
export type Removal = {
	where: 'html' | 'css';
	/**
	 * What sort of thing it was, for grouping in the checks: code or markup that isn't allowed,
	 * a link or an image whose URL isn't, or CSS that isn't.
	 */
	kind: 'markup' | 'link' | 'image' | 'style';
	/** 1-based line in that source, when known. */
	line: number | null;
	/** Offsets of the offending text in that source, when known, for the editor to select. */
	from: number | null;
	to: number | null;
	/** What was removed: `<script>`, `onerror on <img>`, `@import`, `background-image`. */
	what: string;
	reason: string;
};

/** Where something is in a source. */
export type Place = Pick<Removal, 'line' | 'from' | 'to'>;

export const nowhere: Place = { line: null, from: null, to: null };
