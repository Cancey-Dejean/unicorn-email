import { describe, expect, test } from 'vite-plus/test';
import { promotionDocument, promotionFrameSandbox } from './promotion-document';

// The trust boundary in ADR-002. A change here changes what designer content can do to a
// reader, so it should fail loudly and be decided in the ADR, not in passing.
describe('the promotion frame trust boundary', () => {
	test('the sandbox never lets content run code or share the app’s origin', () => {
		const flags = promotionFrameSandbox.split(' ');
		expect(flags).toEqual(['allow-popups', 'allow-popups-to-escape-sandbox']);
		for (const flag of [
			'allow-scripts',
			'allow-same-origin',
			'allow-forms',
			'allow-top-navigation',
			'allow-modals',
			'allow-downloads'
		]) {
			expect(flags).not.toContain(flag);
		}
	});

	test('the document carries a CSP that blocks scripts, network requests and forms', () => {
		const doc = promotionDocument({ html: '<p>Hi</p>', css: 'p { color: red; }' });
		const csp = /http-equiv="Content-Security-Policy" content="([^"]+)"/.exec(doc)?.[1];
		expect(csp).toMatch(
			/^default-src 'none'; style-src 'unsafe-inline'; img-src (https:\/\/\S+\/assets\/ )?data:; font-src data:; form-action 'none'$/
		);
		// Only images on Unicorn Email can load: another site would learn who opened the promotion.
		expect(csp).not.toMatch(/img-src https: /);
		expect(doc).toContain('<base target="_blank">');
	});

	test('CSS can’t close the document’s <style> element, even unsanitized', () => {
		const doc = promotionDocument({ html: '', css: 'p{}</STYLE><script>alert(1)</script>' });
		expect(doc).not.toMatch(/<\/style><script/i);
		expect(doc.match(/<\/style>/gi)).toHaveLength(1);
	});
});
