import { ConvexError } from 'convex/values';
import type { RateLimitedAction } from '@/convex/lib/rateLimits';

const dateFormat = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' });
const timeFormat = new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' });

/** "Oct 14 at 9:30 AM", or "today at…" and "tomorrow at…" when it is. */
export function atLabel(at: number) {
	const day = new Date(at).toDateString();
	const today = new Date();
	const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
	const date =
		day === today.toDateString()
			? 'today'
			: day === tomorrow.toDateString()
				? 'tomorrow'
				: dateFormat.format(at);
	return `${date} at ${timeFormat.format(at)}`;
}

/** What each refusal says (issue 56). Autosaves and named saves use the editor's save status. */
const wording: Partial<Record<RateLimitedAction, (limit: number, when: string) => string>> = {
	follow: (limit, when) =>
		`You’ve followed ${limit} publishers in the last hour. You can follow another ${when}.`,
	report: (limit, when) =>
		`You’ve sent ${limit} reports in the last hour. You can send another ${when}.`,
	upload: (limit, when) =>
		`Your publisher has uploaded ${limit} images in the last hour. You can upload more ${when}.`,
	apply: (limit, when) =>
		`You’ve sent ${limit} applications in the last hour. You can send another ${when}.`,
	createTemplate: (limit, when) =>
		`You’ve created ${limit} templates and promotions in the last hour. You can create another ${when}.`,
	topic: (limit, when) =>
		`Your publisher has added ${limit} topics in the last hour. You can add another ${when}.`,
	series: (limit, when) =>
		`Your publisher has made ${limit} series in the last hour. You can make another ${when}.`,
	updatePromotion: (limit, when) =>
		`Your publisher has updated promotions ${limit} times in the last hour. You can update again ${when}.`,
	compile: (limit, when) =>
		`Your publisher has compiled Tailwind ${limit} times in the last hour. You can try again ${when}.`
};

/** What to tell someone when `error` is a rate limit from `convex/lib/rateLimits.ts`, or null. */
export function rateLimitRefusal(error: unknown): string | null {
	if (!(error instanceof ConvexError)) return null;
	const { code, action, limit, retryAt } = error.data as {
		code?: string;
		action?: RateLimitedAction;
		limit?: number;
		retryAt?: number;
	};
	if (code !== 'RATE_LIMITED' || !action || !limit || !retryAt) return null;
	return wording[action]?.(limit, atLabel(retryAt)) ?? null;
}
