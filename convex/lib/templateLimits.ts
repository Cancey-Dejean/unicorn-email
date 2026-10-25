// Template limits, shared by the Convex functions and the studio editor, which checks them
// before sending (issue 42).

/** Longest `html` or `css` a template may hold, in characters, well inside a Convex document. */
export const maxSourceLength = 200_000;
/** Longest template or promotion name. */
export const maxNameLength = 120;
/** Longest note on a saved revision. */
export const maxNoteLength = 200;
