import { render } from '@react-email/components';
import { createElement } from 'react';
import { expect, test } from 'vite-plus/test';
import { Digest, digestSubjectFor } from '@/emails/digest';

// The notification digest (issue 71), as `convex/notificationSender.ts` renders it.

const props = {
	frequency: 'daily' as const,
	total: 3,
	items: [
		{
			publisherName: 'Alder & Oak <b>',
			title: 'The Autumn Table',
			when: 'Mon 9:30 AM',
			url: 'https://unicornemail.com/inbox/abc'
		},
		{
			publisherName: 'Northwind Coffee',
			title: 'New harvest',
			when: 'Mon 8:10 AM',
			url: 'https://unicornemail.com/inbox/def'
		}
	],
	inboxUrl: 'https://unicornemail.com/inbox',
	settingsUrl: 'https://unicornemail.com/subscriptions?notifications=settings',
	unsubscribeUrl: 'https://example.convex.site/digest/unsubscribe?token=t'
};

test('the digest links each promotion and escapes what publishers wrote', async () => {
	const html = await render(createElement(Digest, props));
	expect(html).toContain('href="https://unicornemail.com/inbox/abc"');
	expect(html).toContain('Alder &amp; Oak &lt;b&gt;');
	expect(html).not.toContain('<b>');
	expect(html).toContain('And 1 more in your inbox.');
	expect(html).toContain('href="https://example.convex.site/digest/unsubscribe?token=t"');
	expect(digestSubjectFor(props)).toBe('3 new promotions from Alder & Oak <b> and others');
	expect(digestSubjectFor({ items: props.items, total: 1 })).toBe(
		'New from Alder & Oak <b> in your inbox'
	);
});
