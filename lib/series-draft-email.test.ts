import { render } from '@react-email/components';
import { createElement } from 'react';
import { expect, test } from 'vite-plus/test';
import { SeriesDraft, seriesDraftSubject } from '@/emails/series-draft';

// The "next issue is ready" email (issue 79), as `convex/seriesEmails.ts` renders it.

test('it says when the issue is due, links to it and escapes what publishers wrote', async () => {
	const props = {
		publisherName: 'Alder & Oak',
		seriesName: 'Bench <b>',
		when: 'Thursday, October 15 at 9:00 AM EDT',
		editUrl: 'https://unicornemail.com/studio/templates/abc123'
	};
	const html = await render(createElement(SeriesDraft, props));
	expect(html).toContain('href="https://unicornemail.com/studio/templates/abc123"');
	expect(html).toContain('Bench &lt;b&gt;');
	expect(html).not.toContain('<b>');
	expect(html).toContain('Thursday, October 15 at 9:00 AM EDT');
	expect(seriesDraftSubject(props)).toBe('The next Bench <b> is ready to edit');
});
