import { render } from '@react-email/components';
import { createElement } from 'react';
import { expect, test } from 'vite-plus/test';
import { NewEmail, newEmailSubject } from '@/emails/new-email';

// The email for one promotion as it arrives, as `convex/notificationSender.ts` renders it.

const props = {
	publisherName: 'Alder & Oak <b>',
	title: 'The Autumn Table',
	readUrl: 'https://unicornemail.com/inbox/abc',
	settingsUrl: 'https://unicornemail.com/subscriptions?notifications=settings',
	unsubscribeUrl: 'https://example.convex.site/digest/unsubscribe?token=t'
};

test('says who it’s from, links to it and to turning it off, and escapes what publishers wrote', async () => {
	const html = await render(createElement(NewEmail, props));
	expect(newEmailSubject(props)).toBe('New email from Alder & Oak <b>');
	expect(html).toContain('Alder &amp; Oak &lt;b&gt;');
	expect(html).not.toContain('<b>');
	expect(html).toContain('The Autumn Table');
	expect(html).toContain('href="https://unicornemail.com/inbox/abc"');
	expect(html).toContain('href="https://example.convex.site/digest/unsubscribe?token=t"');
});
