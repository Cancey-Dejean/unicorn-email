// Appeals (issue 66): a publisher can appeal an admin's decision about them once, with a message,
// and an admin upholds it with a reply or reverses it. Client-safe: no server imports.

/** The longest appeal message, and the longest reply to one. */
export const maxAppealLength = 1000;
export const maxAppealReplyLength = 1000;

/** The decisions a publisher can see in Standing and appeal: their audit actions. */
export const appealableActions = ['promotion.removed', 'publisher.suspended'] as const;

/** The most actions Standing lists, newest first. */
export const maxStandingActions = 50;
