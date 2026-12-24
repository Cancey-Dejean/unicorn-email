import { render } from '@react-email/components';
import { createElement } from 'react';
import { expect, test } from 'vite-plus/test';
import { PlanLimitNear, planLimitNearSubject } from '@/emails/plan-limit-near';

// The "almost used up" email (issue 78), as `convex/planEmails.ts` renders it.

const props = {
	publisherName: 'Alder <b> Oak',
	planName: 'Studio',
	kind: 'sends' as const,
	used: 10,
	limit: 12,
	month: Date.UTC(2026, 10, 1),
	planUrl: 'https://unicornemail.com/studio/plan'
};

test('it says what is used, of which month, links to the plan and escapes names', async () => {
	const html = await render(createElement(PlanLimitNear, props));
	expect(html).toContain('href="https://unicornemail.com/studio/plan"');
	expect(html).toContain('Alder &lt;b&gt; Oak');
	expect(html).not.toContain('<b>');
	// The month as counted, in UTC, wherever this runs.
	expect(planLimitNearSubject(props)).toBe('Alder <b> Oak has used 10 of 12 sends for November');
});

test('followers are told they can still follow', async () => {
	const near = { ...props, kind: 'followers' as const, used: 20_000, limit: 25_000 };
	expect(planLimitNearSubject(near)).toContain('20,000 of 25,000 followers');
	expect(await render(createElement(PlanLimitNear, near))).toContain('People can always follow');
});
