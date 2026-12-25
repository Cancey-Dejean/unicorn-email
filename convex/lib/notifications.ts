// Notifications (issue 71, design 23 option 2): the rules, kept apart from Convex so they can be
// tested on their own. Notices only: a promotion's name and publisher, linking into the inbox.

export type NotifyMode = 'digest' | 'browser' | 'both';
/** `instant` emails each promotion as it arrives; the others are digests. */
export type Frequency = 'instant' | 'daily' | 'weekly';
type DigestFrequency = Exclude<Frequency, 'instant'>;

export const usesDigest = (mode: NotifyMode | undefined) => mode === 'digest' || mode === 'both';
export const usesBrowser = (mode: NotifyMode | undefined) => mode === 'browser' || mode === 'both';

/** The digest goes at this hour, in the subscriber's own time zone; weekly ones on Monday. */
export const digestHour = 8;
/** Most promotions one digest lists; it says how many more there are. */
export const maxDigestItems = 30;
/** Most browsers one person can have notifications in. */
export const maxPushSubscriptions = 10;
export const digestSender = 'Unicorn Email <digest@unicornemail.com>';
export const newEmailSender = 'Unicorn Email <inbox@unicornemail.com>';
export const defaultTimeZone = 'UTC';

const hour = 60 * 60 * 1000;
const periodMs: Record<DigestFrequency, number> = { daily: 24 * hour, weekly: 7 * 24 * hour };

export function isTimeZone(timeZone: string) {
	if (timeZone.length > 64) return false;
	try {
		new Intl.DateTimeFormat('en-US', { timeZone });
		return true;
	} catch {
		return false;
	}
}

/** The local hour (0–23) and weekday ("Mon") at `now` in `timeZone`. */
export function localTime(now: number, timeZone: string) {
	const parts = new Intl.DateTimeFormat('en-US', {
		timeZone,
		hour: 'numeric',
		hourCycle: 'h23',
		weekday: 'short'
	}).formatToParts(now);
	return {
		hour: Number(parts.find((p) => p.type === 'hour')?.value),
		weekday: parts.find((p) => p.type === 'weekday')?.value
	};
}

/**
 * Whether a digest is due at `now`: 8am where they are (Monday for weekly), and not already sent
 * in this hour's run or the one before. Hourly runs can land a little early or late, so "already
 * sent" means within most of a period, not exactly one.
 */
export function digestDue(
	settings: { digest: boolean; frequency: Frequency; timeZone: string; digestSentAt?: number },
	now: number
) {
	if (!settings.digest || settings.frequency === 'instant') return false;
	const local = localTime(now, settings.timeZone);
	if (local.hour !== digestHour) return false;
	if (settings.frequency === 'weekly' && local.weekday !== 'Mon') return false;
	return (
		settings.digestSentAt === undefined ||
		now - settings.digestSentAt > periodMs[settings.frequency] - 2 * hour
	);
}

/**
 * Where a digest's list starts: the last one, or one period back for the first. Never before they
 * stopped getting an email for each promotion.
 */
export const digestSince = (
	settings: { frequency: DigestFrequency; digestSentAt?: number; instantUntil?: number },
	now: number
) =>
	Math.max(settings.digestSentAt ?? now - periodMs[settings.frequency], settings.instantUntil ?? 0);

/** Inbox path of a delivery, for the emails' links and a notification's click. */
export const deliveryPath = (deliveryId: string) => `/inbox/${deliveryId}`;
export const unsubscribePath = '/digest/unsubscribe';
export const notificationSettingsPath = '/subscriptions?notifications=settings';
