import { expect, type Locator } from '@playwright/test';

/**
 * Whether the deployment under test serves promotions from the content origin (issue 62). CI sets
 * `E2E_CONTENT_ORIGIN=on`, as the dev deployment has the `contentOrigin` flag on, so frames that
 * quietly fall back to rendering in place fail there. Locally either way passes.
 */
const expectContentOrigin = process.env.E2E_CONTENT_ORIGIN === 'on';

/**
 * Which promotion a frame shows, the same however it loads: its content-origin link without the
 * expiry and signature, which change by the hour, or its in-place document.
 */
export async function frameSource(frame: Locator) {
	const src = await frame.getAttribute('src');
	if (src) {
		const url = new URL(src);
		expect(url.hostname).toMatch(/\.convex\.site$/);
		expect(url.pathname).toMatch(/^\/content\//);
		return `${url.origin}${url.pathname}?p=${url.searchParams.get('p')}`;
	}
	expect(expectContentOrigin, 'the frame rendered in place, not from the content origin').toBe(
		false
	);
	return (await frame.getAttribute('srcdoc')) ?? '';
}

/** The text of the promotion in a frame, wherever it loads from. */
export function frameText(frame: Locator) {
	return frame.contentFrame().locator('body').innerText();
}
