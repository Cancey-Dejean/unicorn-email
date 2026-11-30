// Template limits, shared by the Convex functions and the studio editor, which checks them
// before sending (issue 42).

/** Longest `html` or `css` a template may hold, in characters, well inside a Convex document. */
export const maxSourceLength = 200_000;
/**
 * Longest interactive draft manifest, in characters of its JSON (issue 77). Generous beside
 * `maxManifestBytes`, the checked manifest's limit, since a draft holds props as typed.
 */
export const maxDraftManifestLength = 200_000;
/** The most past promotions New promotion offers to start from, newest first (issue 70). */
export const maxPastPromotions = 30;
/** Longest snippet, in characters of HTML (issue 70). */
export const maxSnippetLength = 50_000;
/** The most snippets a publisher keeps. */
export const maxSnippets = 200;
/** Longest template, promotion or snippet name. */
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
