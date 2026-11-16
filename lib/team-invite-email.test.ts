import { render } from '@react-email/components';
import { createElement } from 'react';
import { expect, test } from 'vite-plus/test';
import { TeamInvite, teamInviteSubject } from '@/emails/team-invite';

// The team invite email (issue 69), as `convex/teamEmails.ts` renders it.

const props = {
	publisherName: 'Alder & Oak <b>',
	inviterName: 'Maya Lindqvist',
	roleSentence: 'As a designer you can make, edit and publish promotions, and see their reports.',
	joinUrl: 'https://unicornemail.com/join/abc123'
};

test('the invite email holds the link and escapes what publishers wrote', async () => {
	const email = createElement(TeamInvite, props);
	const html = await render(email);
	expect(html).toContain('href="https://unicornemail.com/join/abc123"');
	expect(html).toContain('Alder &amp; Oak &lt;b&gt;');
	expect(html).not.toContain('<b>');
	expect(await render(email, { plainText: true })).toContain(
		'https://unicornemail.com/join/abc123'
	);
	expect(teamInviteSubject(props)).toBe('Maya Lindqvist invited you to Alder & Oak <b>');
});
