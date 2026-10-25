// Template limits, shared by the Convex functions and the studio editor, which checks them
// before sending (issue 42).

/** Longest `html` or `css` a template may hold, in characters, well inside a Convex document. */
export const maxSourceLength = 200_000;
/** Longest template or promotion name. */
export const maxNameLength = 120;
/** Longest note on a saved revision. */
export const maxNoteLength = 200;
/**
 * Largest sanitized promotion, in UTF-8 bytes of HTML plus CSS. Escaping can make the output
 * longer than the source, and the stored artifact has to fit well inside a Convex document.
 */
export const maxArtifactBytes = 600_000;
/** Longest subject, which is the promotion's title in the inbox. */
export const maxSubjectLength = 150;
/** Longest preheader, the line shown beside the subject. */
export const maxPreheaderLength = 200;
