/**
 * Something the sanitizer took out, and where it was in the designer's source. The prepublish
 * checks (issue 47) show these, so each says what was removed and why in plain words.
 */
export type Removal = {
	where: 'html' | 'css';
	/** 1-based line in that source, when known. */
	line: number | null;
	/** What was removed: `<script>`, `onerror on <img>`, `@import`, `background-image`. */
	what: string;
	reason: string;
};
