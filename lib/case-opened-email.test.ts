import { render } from '@react-email/components';
import { createElement } from 'react';
import { expect, test } from 'vite-plus/test';
import { CaseOpened, caseOpenedSubject } from '../emails/case-opened';

test('the email about a new case says the reason, how long there is, and where to answer', async () => {
	const props = {
		brand: 'Alder & Oak',
		title: 'The Autumn Table',
		reason: 'Wrong price or offer',
		moderatorUrl: 'https://unicornemail.com/moderation#brand'
	};
	expect(caseOpenedSubject(props)).toBe('A reader reported “The Autumn Table”');
	const element = createElement(CaseOpened, props);
	expect(await render(element)).toContain('href="https://unicornemail.com/moderation#brand"');
	const text = (await render(element, { plainText: true })).replace(/\s+/g, ' ');
	expect(text).toContain('Their reason: Wrong price or offer.');
	expect(text).toContain('If nobody closes it in 3 days, it goes to Unicorn Email.');
	expect(text).toContain('answer reports for Alder & Oak');
});
