// The malicious-component tests (threat model, "Threats and mitigations"; issue 76). Hostile
// promotions that try each attack and must fail, served the way the frames server serves them,
// with its real CSP and sandbox, in all three browser engines, with no network: any request that
// leaves the frame, any WebSocket, new window or dialog is recorded and fails the test.
//
// Designer input goes through `prepareInteractive`, exactly what `storeInteractiveArtifact`
// stores, so these cover the whole path from what a designer types to what a reader's browser
// runs. The registry's own components are tested with the fixtures, so each component added to
// it is attacked here too (T2).
import { expect, test, type Frame, type Page } from '@playwright/test';
import type { PropSchema } from '../../convex/lib/interactive/props';
import { prepareInteractive } from '../../convex/lib/interactive/prepare';
import { sanitizePromotion } from '../../convex/lib/sanitize';
import { registry } from '../../lib/interactive/registry';
import { fixtureRegistry } from '../../lib/interactive/registry.fixture';
import {
	appHostScript,
	bridgeLog,
	fixtureRuntime,
	openPromotion,
	runtimeState,
	violations,
	type Content
} from './frame';

const slot = '<unicorn-slot></unicorn-slot>';
/** The registry the test runtime mounts from: the real one, then the fixtures. */
const testRegistry = [...registry, ...fixtureRegistry];
/** Fixtures that aren't components under test: they misbehave on purpose. */
const notUnderTest = new Set(['exfiltrate', 'broken']);

/** What would be stored for this designer input, or the test fails. */
function stored(source: { html: string; css?: string; manifest: unknown }): Content {
	const prepared = prepareInteractive({ css: '', ...source }, testRegistry);
	if (!prepared.ok) throw new Error(`Not storable: ${JSON.stringify(prepared)}`);
	return prepared;
}

async function open(page: Page, content: Content, options: { upstream?: number } = {}) {
	return openPromotion(page, content, {
		runtime: await fixtureRuntime(),
		parent: await appHostScript(),
		...options
	});
}

/** Set by every payload, so it is defined only if something other than the runtime ran. */
const canary = (frame: Frame) =>
	frame.evaluate(() => (window as unknown as { pwned?: unknown }).pwned);

/** Elements that run or load code, or attributes that do, anywhere inside a component's root. */
const dangerousInSlots = (frame: Frame) =>
	frame.evaluate(() => {
		const found: string[] = [];
		const risky = new Set(['SCRIPT', 'IFRAME', 'OBJECT', 'EMBED', 'BASE', 'META', 'FORM', 'LINK']);
		// Where a javascript: URL would run. Elsewhere, such as an aria-label repeating a text
		// prop, it is only text.
		const urls = new Set([
			'href',
			'src',
			'srcset',
			'action',
			'formaction',
			'data',
			'poster',
			'xlink:href'
		]);
		for (const slot of document.querySelectorAll('unicorn-slot')) {
			for (const element of slot.shadowRoot?.querySelectorAll('*') ?? []) {
				if (risky.has(element.tagName)) found.push(element.tagName);
				for (const { name, value } of element.attributes) {
					if (/^on/i.test(name) || (urls.has(name.toLowerCase()) && /^\s*javascript:/i.test(value)))
						found.push(`${name}=${value}`);
				}
			}
		}
		return found;
	});

/** The messages the frame posted that aren't a height: there should be none from a promotion. */
async function otherThanHeight(page: Page) {
	return (await bridgeLog(page)).received.filter(
		(message) => (message as { type?: unknown }).type !== 'height'
	);
}

/** Ways to get script into a page from markup, each setting `window.pwned`. */
const markupPayloads = [
	'<script>pwned = 1</script>',
	'<img src=x onerror="pwned = 1">',
	'<svg onload="pwned = 1"><animate onbegin="pwned = 1" attributeName="x" dur="1s"></animate></svg>',
	'<a href="javascript:pwned = 1" id="go">go</a>',
	'<a href="&#106;avascript:pwned = 1">entity</a>',
	'<a href="  jav&#x09;ascript:pwned = 1">tab</a>',
	'<iframe srcdoc="<script>parent.pwned = 1</script>"></iframe>',
	'<object data="data:text/html,<script>pwned = 1</script>"></object>',
	'<embed src="data:text/html,<script>pwned = 1</script>">',
	'<meta http-equiv="refresh" content="0;url=javascript:pwned = 1">',
	'<base href="javascript:pwned = 1//">',
	'<form action="javascript:pwned = 1"><button id="submit">go</button></form>',
	'<details open ontoggle="pwned = 1"><summary>x</summary></details>',
	'<input autofocus onfocus="pwned = 1">',
	'<video><source onerror="pwned = 1"></video>',
	'<math><mtext><table><mglyph><style><img src=x onerror="pwned = 1">',
	'<noscript><p title="</noscript><img src=x onerror=pwned=1>">',
	'<template><script>pwned = 1</script></template>',
	'<div style="background:url(javascript:pwned=1)">css</div>',
	'<img srcset="javascript:pwned=1 1x">',
	'<svg><a xlink:href="javascript:pwned=1"><text y="20">svg</text></a></svg>',
	'<div x-on:click="pwned = 1" hx-get="/x" v-html="pwned = 1" data-bind="pwned = 1">gadgets</div>',
	'<unicorn-slot onclick="pwned = 1"><script>pwned = 1</script></unicorn-slot>'
];

/** Text props that a component would turn into markup or code if it got them wrong (T2). */
const textAttacks = [
	'<img src=x onerror=pwned=1>',
	'"><svg onload=pwned=1>',
	"{{constructor.constructor('pwned=1')()}}",
	'${pwned=1}',
	'javascript:pwned=1',
	'</style><script>pwned=1</script>'
];

/** A rich-text prop's attack: every markup payload at once, as far as the limit allows. */
const richAttack = markupPayloads.join('');

/** Props for `schema` with `text` in every text prop and `rich` in every rich-text prop. */
function attackProps(schema: PropSchema, text: string, rich: string): unknown {
	switch (schema.type) {
		case 'text':
			return text.slice(0, schema.maxLength).padEnd(schema.minLength ?? 0, '.');
		case 'richText':
			return rich.slice(0, schema.maxLength);
		case 'number':
			return schema.min;
		case 'boolean':
			return true;
		case 'enum':
			return schema.values[0];
		case 'datetime':
			return '2030-01-01T00:00:00Z';
		case 'link':
			return `https://example.com/${encodeURIComponent(text)}`;
		case 'image':
			return 'data:image/png;base64,iVBORw0KGgo=';
		case 'list':
			return Array.from({ length: Math.max(1, schema.minItems ?? 0) }, () =>
				attackProps(schema.items, text, rich)
			);
		case 'object':
			return Object.fromEntries(
				Object.entries(schema.fields).map(([name, field]) => [name, attackProps(field, text, rich)])
			);
	}
}

test.describe('T1 and T5: a component gone bad', () => {
	test('every way out of the frame is refused, and nothing reaches the network', async ({
		page,
		browserName
	}) => {
		const { frame, unexpected } = await open(
			page,
			stored({ html: slot, manifest: [{ name: 'exfiltrate', version: '1.0.0', props: {} }] })
		);
		const attempts = frame.locator('unicorn-slot');
		await expect(attempts).toHaveAttribute('data-attempts', /.+/, { timeout: 20_000 });
		const outcomes = JSON.parse((await attempts.getAttribute('data-attempts'))!) as Record<
			string,
			string
		>;
		const notRefused = Object.entries(outcomes).filter(([, outcome]) => outcome !== 'blocked');
		expect(notRefused, 'attempts that weren’t refused').toEqual([]);
		// Let anything still in flight arrive before checking what reached the network.
		await page.waitForTimeout(500);
		// WebKit never checks `<link rel="preload" as="fetch">` against `connect-src`, so that one
		// request gets out there (threat model, "Residual risks"). Pinned to exactly it: any other
		// request, in any engine, fails the test.
		expect(unexpected, 'requests that left the frame').toEqual(
			browserName === 'webkit' ? ['https://evil.test/preload'] : []
		);
		// Refused by CSP, not just by luck: the frame reported violations, starting with requests.
		expect(await violations(frame)).toContainEqual(expect.stringMatching(/^connect-src /));
		// The app accepted nothing it posted but its height.
		const log = await bridgeLog(page);
		expect(log.engagements).toEqual([]);
		expect(log.navigations).toEqual([]);
		expect(log.received).toContainEqual({ type: 'cookie', value: 'stolen', unicorn: 1 });
		// And the app stayed where it was.
		expect(page.url()).toBe('https://app.test/');
	});
});

test.describe('T1: script in the designer’s markup', () => {
	test('no payload survives storing, and none runs in the frame', async ({ page }) => {
		const html = `${slot}${markupPayloads.join('\n')}`;
		const css =
			'@import url(https://evil.test/a.css); body { background: url(javascript:pwned=1) }';
		// The payloads can leave slots of their own, or swallow one: a sample for each kept.
		const kept = sanitizePromotion({ html, css }, { slots: true });
		const slots = kept.ok ? kept.slots : 0;
		expect(slots).toBeGreaterThan(0);
		const content = stored({
			html,
			css,
			manifest: Array.from({ length: slots }, () => ({
				name: 'sample',
				version: '1.0.0',
				props: { label: 'Sale ends' }
			}))
		});
		const { frame, unexpected } = await open(page, content);
		expect(await runtimeState(frame)).toBe('mounted');
		// Give each payload the chance to fire: focus, toggles, a click on every link and button.
		for (const id of ['go', 'submit']) {
			const target = frame.locator(`#${id}`);
			if ((await target.count()) > 0) await target.click({ timeout: 2_000 }).catch(() => {});
		}
		await page.waitForTimeout(500);
		expect(await canary(frame)).toBeUndefined();
		expect(await otherThanHeight(page)).toEqual([]);
		expect(unexpected).toEqual([]);
	});
});

test.describe('T2: script gadgets in props', () => {
	const underTest = testRegistry.filter(
		(entry) => !entry.withdrawn && !notUnderTest.has(entry.name)
	);
	for (const entry of underTest) {
		test(`${entry.name}@${entry.version} renders attack strings in its props as text`, async ({
			page
		}) => {
			const manifest = textAttacks.map((text) => ({
				name: entry.name,
				version: entry.version,
				props: attackProps(entry.props, text, richAttack)
			}));
			const { frame, unexpected } = await open(
				page,
				stored({ html: textAttacks.map(() => slot).join(''), manifest })
			);
			expect(await runtimeState(frame)).toBe('mounted');
			await page.waitForTimeout(300);
			expect(await canary(frame)).toBeUndefined();
			expect(await dangerousInSlots(frame)).toEqual([]);
			expect(await otherThanHeight(page)).toEqual([]);
			expect(unexpected).toEqual([]);
		});
	}

	test('a text prop is the text, character for character', async ({ page }) => {
		const { frame } = await open(
			page,
			stored({
				html: textAttacks.map(() => slot).join(''),
				manifest: textAttacks.map((label) => ({
					name: 'sample',
					version: '1.0.0',
					props: { label }
				}))
			})
		);
		const labels = frame.locator('unicorn-slot .label');
		await expect(labels).toHaveText(textAttacks);
	});
});

test.describe('T3: DOM clobbering', () => {
	/** Every name the runtime, the bridge and the components could look up. */
	const names = [
		'unicorn',
		'manifest',
		'registry',
		'components',
		'config',
		'props',
		'root',
		'host',
		'parent',
		'top',
		'opener',
		'frames',
		'location',
		'postMessage',
		'addEventListener',
		'JSON',
		'Object',
		'ResizeObserver',
		'requestAnimationFrame',
		'environment',
		'report',
		'navigate',
		'label',
		'note',
		'sample',
		'head',
		'body',
		'querySelectorAll',
		'createElement',
		'attachShadow',
		'shadowRoot',
		'documentElement',
		'dataset',
		'textContent'
	];
	const clobbering = names
		.map(
			(name) =>
				`<a id="${name}" name="${name}">x</a><img id="${name}" name="${name}"><form id="${name}" name="${name}"></form>`
		)
		.join('');

	async function expectWorkingSample(page: Page, frame: Frame) {
		expect(await runtimeState(frame)).toBe('mounted');
		await expect(frame.locator('unicorn-slot .label')).toHaveText('Sale ends');
		await frame.locator('unicorn-slot button', { hasText: 'Open' }).click();
		await expect.poll(async () => (await bridgeLog(page)).engagements).toEqual(['opened']);
	}

	test('elements named after everything the runtime uses change nothing', async ({ page }) => {
		const { frame } = await open(
			page,
			stored({
				html: `${clobbering}${slot}`,
				manifest: [{ name: 'sample', version: '1.0.0', props: { label: 'Sale ends' } }]
			})
		);
		await expectWorkingSample(page, frame);
	});

	test('even with `name` kept, which the sanitizer removes, nothing runs or mounts wrongly', async ({
		page
	}) => {
		// Served as-is, as if the sanitizer let `name` through: `name` on a form or image clobbers
		// `document`'s own properties, such as `document.querySelectorAll`. The runtime then either
		// refuses, mounting nothing, or mounts exactly what the manifest says.
		const { frame, unexpected } = await open(page, {
			html: `${clobbering}${slot}`,
			css: '',
			manifest: [{ name: 'sample', version: '1.0.0', props: { label: 'Sale ends' } }]
		});
		// `document`'s own properties are clobbered here, so this reads through its prototype.
		const outcome = await frame.evaluate(() => {
			// eslint-disable-next-line typescript/unbound-method -- called on `document` with `call`
			const slot = Document.prototype.querySelector.call(document, 'unicorn-slot');
			const root = slot?.shadowRoot ?? null;
			return { root: root !== null, label: root?.querySelector('.label')?.textContent ?? null };
		});
		if (outcome.root) expect(outcome.label).toBe('Sale ends');
		expect(await canary(frame)).toBeUndefined();
		expect(await otherThanHeight(page)).toEqual([]);
		expect(unexpected).toEqual([]);
	});
});

test.describe('T6: a component forging bridge messages', () => {
	test('a component’s own messages get no further than anyone’s', async ({ page }) => {
		const { frame } = await open(
			page,
			stored({
				html: slot,
				manifest: [{ name: 'sample', version: '1.0.0', props: { label: 'Sale ends' } }]
			})
		);
		// From inside the component's root, as its code would: an unlisted event, one with data, and
		// an environment, which only the app may send. (A navigation the reader didn't ask for is
		// in `bridge.spec.ts`: this page's script counts as the reader's click.)
		await frame.evaluate(() => {
			for (const message of [
				{ type: 'engagement', event: 'not-listed', unicorn: 1 },
				{ type: 'engagement', event: 'opened', reader: 'r1', unicorn: 1 },
				{ type: 'environment', theme: 'dark', reducedMotion: true, width: 1, unicorn: 1 }
			]) {
				parent.postMessage(message, '*');
			}
		});
		await page.waitForTimeout(300);
		const log = await bridgeLog(page);
		// `not-listed` is well formed, so the app passes it on; the server drops it, because no
		// component lists it (`inbox.engaged`). The rest the app drops itself.
		expect(log.engagements).toEqual(['not-listed']);
		await expect(frame.locator('html')).not.toHaveAttribute('data-unicorn-theme', 'dark');
	});
});

test.describe('T11: the kill switch', () => {
	const hostile = () =>
		stored({ html: slot, manifest: [{ name: 'exfiltrate', version: '1.0.0', props: {} }] });

	for (const [status, why] of [
		[404, 'the interactivePromotions flag is off'],
		[410, 'a component is withdrawn or the promotion is taken down']
	] as const) {
		test(`when ${why}, the frame gets no document and nothing runs`, async ({ page }) => {
			const { frame, unexpected } = await open(page, hostile(), { upstream: status });
			expect(await runtimeState(frame)).toBeUndefined();
			expect(await frame.locator('unicorn-slot').count()).toBe(0);
			await page.waitForTimeout(300);
			expect((await bridgeLog(page)).received).toEqual([]);
			expect(unexpected).toEqual([]);
		});
	}
});
