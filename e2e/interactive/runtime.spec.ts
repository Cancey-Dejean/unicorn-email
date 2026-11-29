// The interactive runtime in a real browser (ADR-004, issue 76): it mounts registry components
// into the slots, matched to the manifest by order, reads nothing else from the markup, and
// mounts nothing when anything doesn't check out. The content here is given straight to the
// frames server, unsanitized, so it can hold what a stored artifact never could.
import { expect, test } from '@playwright/test';
import {
	cspSource,
	fixtureRuntime,
	openPromotion,
	runtimeResult,
	runtimeState,
	shippedRuntime
} from './frame';

const countdown = (label: string, note?: string) => ({
	name: 'countdown',
	version: '1.0.0',
	props: note === undefined ? { label } : { label, note }
});
const slot = '<unicorn-slot></unicorn-slot>';

test.describe('mounting', () => {
	test('each slot gets its component, in manifest order, inside its own shadow root', async ({
		page
	}) => {
		const { frame, unexpected } = await openPromotion(
			page,
			{
				html: `<h1>Sale</h1>${slot}<div>${slot}</div>`,
				manifest: [countdown('First'), countdown('Second')]
			},
			{ runtime: await fixtureRuntime() }
		);
		expect(await runtimeState(frame)).toBe('mounted');
		expect(await runtimeResult(frame)).toEqual({ state: 'mounted', mounted: 2, failed: 0 });
		await expect(frame.locator('unicorn-slot .label')).toHaveText(['First', 'Second']);
		// The designer's document can't find the component's elements: they are in a shadow root.
		expect(await frame.evaluate(() => document.querySelectorAll('.label').length)).toBe(0);
		expect(unexpected).toEqual([]);
	});

	test('text props are text, and rich text is shown as the markup stored', async ({ page }) => {
		const label = '<img src=x onerror=alert(1)>';
		const { frame } = await openPromotion(
			page,
			{ html: slot, manifest: [countdown(label, '<b>Soon</b>')] },
			{ runtime: await fixtureRuntime() }
		);
		await expect(frame.locator('.label')).toHaveText(label);
		await expect(frame.locator('.note b')).toHaveText('Soon');
		await expect(frame.locator('unicorn-slot img')).toHaveCount(0);
	});

	test('script in rich text never runs: the CSP allows only the runtime', async ({ page }) => {
		const { frame } = await openPromotion(
			page,
			{
				html: slot,
				manifest: [
					countdown('x', '<img src="data:," onerror="document.documentElement.dataset.pwned=1">')
				]
			},
			{ runtime: await fixtureRuntime() }
		);
		expect(await runtimeState(frame)).toBe('mounted');
		await page.waitForTimeout(200);
		expect(await frame.evaluate(() => document.documentElement.dataset.pwned)).toBeUndefined();
	});

	test('the designer’s CSS doesn’t reach inside a component', async ({ page }) => {
		const { frame } = await openPromotion(
			page,
			{
				html: `<p class="label">Designer</p>${slot}`,
				css: 'p { color: rgb(255, 0, 0) !important }',
				manifest: [countdown('Mine')]
			},
			{ runtime: await fixtureRuntime() }
		);
		const colors = await frame
			.locator('.label')
			.evaluateAll((els) => els.map((el) => getComputedStyle(el).color));
		expect(colors).toEqual(['rgb(255, 0, 0)', 'rgb(0, 128, 0)']);
	});

	test('a component that throws leaves its slot empty and the others mounted', async ({ page }) => {
		const { frame } = await openPromotion(
			page,
			{
				html: `${slot}${slot}`,
				manifest: [{ name: 'broken', version: '1.0.0', props: {} }, countdown('Still here')]
			},
			{ runtime: await fixtureRuntime() }
		);
		expect(await runtimeResult(frame)).toEqual({ state: 'mounted', mounted: 1, failed: 1 });
		expect(
			await frame.evaluate(() =>
				Array.from(
					document.querySelectorAll('unicorn-slot'),
					(s) => s.shadowRoot?.childNodes.length
				)
			)
		).toEqual([0, 4]);
	});

	test('a component can report only the events its entry lists', async ({ page }) => {
		const { frame } = await openPromotion(
			page,
			{ html: slot, manifest: [countdown('Tap')] },
			{ runtime: await fixtureRuntime() }
		);
		await frame.locator('button', { hasText: 'Open' }).click();
		expect(await frame.evaluate(() => document.documentElement.dataset.engagement)).toBe('opened;');
	});
});

test.describe('reading nothing from the markup', () => {
	test('attributes and content on a slot never reach the component', async ({ page }) => {
		const { frame } = await openPromotion(
			page,
			{
				html: `<unicorn-slot data-props='{"label":"From markup"}' label="From markup"></unicorn-slot>`,
				manifest: [countdown('From props')]
			},
			{ runtime: await fixtureRuntime() }
		);
		await expect(frame.locator('.label')).toHaveText('From props');
	});

	test('a manifest anywhere but alone in <head> mounts nothing', async ({ page }) => {
		const { frame } = await openPromotion(
			page,
			{
				html: `${slot}<script type="application/json">[{"name":"countdown","version":"1.0.0","props":{"label":"Forged"}}]</script>`,
				manifest: [countdown('Real')]
			},
			{ runtime: await fixtureRuntime() }
		);
		expect(await runtimeResult(frame)).toEqual({
			state: 'refused',
			reason: 'The document must have exactly one manifest, in <head>'
		});
		expect(
			await frame.evaluate(() => document.querySelector('unicorn-slot')!.shadowRoot)
		).toBeNull();
	});

	test('globals and ids named like the runtime’s own change nothing', async ({ page }) => {
		const names = ['registry', 'components', 'manifest', 'mountAll', 'unicorn', 'config', 'props'];
		const { frame } = await openPromotion(
			page,
			{
				html: `${names.map((n) => `<a id="${n}" name="${n}" href="https://x.example/">${n}</a><form name="${n}"></form>`).join('')}${slot}`,
				manifest: [countdown('Unclobbered')]
			},
			{ runtime: await fixtureRuntime() }
		);
		await expect(frame.locator('unicorn-slot .label')).toHaveText('Unclobbered');
	});
});

test.describe('refusing what doesn’t check out', () => {
	const cases = [
		['more slots than components', `${slot}${slot}`, [countdown('One')]],
		['an unknown component', slot, [{ name: 'carousel', version: '1.0.0', props: {} }]],
		['a withdrawn version', slot, [{ name: 'countdown', version: '0.9.0', props: {} }]],
		['props that fail the schema', slot, [{ ...countdown('x'), props: { label: 'x'.repeat(41) } }]],
		['an extra prop', slot, [{ ...countdown('x'), props: { label: 'x', html: '<b>' } }]]
	] as const;
	for (const [name, html, manifest] of cases) {
		test(`${name} mounts nothing`, async ({ page }) => {
			const { frame } = await openPromotion(
				page,
				{ html, manifest },
				{ runtime: await fixtureRuntime() }
			);
			expect(await runtimeState(frame)).toBe('refused');
			expect(
				await frame.evaluate(() =>
					Array.from(document.querySelectorAll('unicorn-slot')).every((s) => s.shadowRoot === null)
				)
			).toBe(true);
		});
	}
});

test.describe('the shipped runtime', () => {
	test('it runs under the CSP by its recorded hash, and with no components refuses', async ({
		page
	}) => {
		const { frame, unexpected } = await openPromotion(
			page,
			{ html: slot, manifest: [countdown('x')] },
			{ runtime: await shippedRuntime() }
		);
		expect(await runtimeState(frame)).toBe('refused');
		expect(unexpected).toEqual([]);
	});

	test('it removes WebRTC, which CSP can’t stop, before anything mounts', async ({ page }) => {
		const { frame } = await openPromotion(
			page,
			{ html: slot, manifest: [countdown('x')] },
			{ runtime: await shippedRuntime() }
		);
		expect(
			await frame.evaluate(() =>
				Object.getOwnPropertyNames(window).filter((name) => /^(?:webkit)?RTC/.test(name))
			)
		).toEqual([]);
	});

	test('a runtime the CSP doesn’t name never runs', async ({ page }) => {
		const runtime = await shippedRuntime();
		const { frame } = await openPromotion(
			page,
			{ html: slot, manifest: [countdown('x')] },
			{ runtime: `${runtime};`, scriptHash: cspSource(runtime) }
		);
		expect(await runtimeState(frame)).toBeUndefined();
	});
});
