// quiz@1.0.0 in the real frame (issue 280; design 31, option 1): one question at a time, moving on
// with Next and Back, which result the answers lead to, starting over, what it reports and what it
// never does, a result's link, a height that never changes, and reduced motion.
//
// The props go through `prepareInteractive`, exactly what `storeInteractiveArtifact` stores.
import { expect, test, type Frame, type Page } from '@playwright/test';
import { prepareInteractive } from '../../convex/lib/interactive/prepare';
import { registry } from '../../lib/interactive/registry';
import {
	appHostScript,
	bridgeLog,
	fixtureRuntime,
	openPromotion,
	runtimeState,
	shippedRuntime
} from './frame';

const slot = '<unicorn-slot></unicorn-slot>';

const questions = [
	{
		text: 'Who sits down most nights?',
		answers: ['Two or three', 'Four to six', 'It changes', 'Eight or more']
	},
	{
		text: 'Where will it go?',
		answers: ['Kitchen corner', 'Dining room', 'Room for everything', 'Big open space']
	},
	{
		text: 'Which shape do you like?',
		answers: ['Round', 'Rectangle', 'One that extends', 'Long and narrow']
	}
];
const names = ['The Nook table', 'The Fjord table', 'The Larch table', 'The Hall table'];

const props = (more: Record<string, unknown> = {}) => ({
	title: 'Which table suits you?',
	questions,
	results: names.map((title, i) => ({
		title,
		// One far longer than the rest, so a height that followed the result would show.
		text: 'Solid oak, made to order. '.repeat(i === 3 ? 10 : 1),
		link: `https://alder-oak.example/${i}`,
		linkText: 'See it'
	})),
	...more
});

async function open(
	page: Page,
	quizzes: unknown[] = [props()],
	{ runtime, html, parent }: { runtime?: string; html?: string; parent?: string } = {}
) {
	const manifest = quizzes.map((p) => ({ name: 'quiz', version: '1.0.0', props: p }));
	const prepared = prepareInteractive(
		{ html: html ?? manifest.map(() => slot).join(''), css: '', manifest },
		registry
	);
	if (!prepared.ok) throw new Error(`Not storable: ${JSON.stringify(prepared)}`);
	const { frame, unexpected } = await openPromotion(page, prepared, {
		runtime: runtime ?? (await fixtureRuntime()),
		parent
	});
	expect(await runtimeState(frame)).toBe('mounted');
	return { frame, unexpected };
}

const inSlot = (frame: Frame, selector: string) => frame.locator(`unicorn-slot ${selector}`);
const engagement = (frame: Frame) =>
	frame.evaluate(() => document.documentElement.dataset.engagement ?? '');
const radio = (frame: Frame, name: string) => frame.getByRole('radio', { name, exact: true });
const next = (frame: Frame) => frame.getByRole('button', { name: /^(Next|See your match)$/ });

/** Answers every question by position, moving on after each. */
async function answer(frame: Frame, choices: number[]) {
	for (const [n, choice] of choices.entries()) {
		await radio(frame, questions[n].answers[choice]).check();
		await next(frame).click();
	}
}
const expectResult = (frame: Frame, name: string) =>
	expect(frame.getByRole('heading', { name })).toBeFocused();

test('it opens on the first question, with nothing chosen and Next off', async ({ page }) => {
	const { frame, unexpected } = await open(page);
	await expect(frame.getByRole('region', { name: 'Which table suits you?' })).toBeVisible();
	await expect(
		frame.getByRole('group', { name: 'Question 1 of 3 Who sits down most nights?' })
	).toBeVisible();
	await expect(frame.getByRole('radio')).toHaveCount(4);
	for (const text of questions[0].answers) await expect(radio(frame, text)).not.toBeChecked();
	await expect(next(frame)).toBeDisabled();
	await expect(frame.getByRole('button')).toHaveCount(1);
	expect(await frame.evaluate(() => document.activeElement === document.body)).toBe(true);
	expect(await engagement(frame)).toBe('');
	expect(unexpected).toEqual([]);
});

test('choosing alone moves nothing; Next moves on and takes focus, and Back keeps answers', async ({
	page
}) => {
	const { frame } = await open(page);
	await radio(frame, 'Four to six').check();
	await expect(radio(frame, 'Four to six')).toBeVisible();
	await next(frame).click();
	const second = frame.getByRole('heading', { name: 'Question 2 of 3 Where will it go?' });
	await expect(second).toBeFocused();
	await expect(radio(frame, 'Four to six')).toHaveCount(0);
	await expect(next(frame)).toBeDisabled();
	await frame.getByRole('button', { name: 'Back' }).click();
	await expect(frame.getByRole('heading', { name: /^Question 1/ })).toBeFocused();
	await expect(radio(frame, 'Four to six')).toBeChecked();
	await expect(next(frame)).toBeEnabled();
});

for (const [choices, result, why] of [
	[[1, 1, 2], 1, 'the one chosen most often'],
	[[3, 0, 0], 0, 'the one chosen most often, though not first'],
	[[2, 0, 3], 2, 'in a tie, the earliest answer'],
	[[3, 3, 3], 3, 'the only one chosen']
] as const) {
	test(`the answers ${choices.join(', ')} lead to result ${result}: ${why}`, async ({ page }) => {
		const { frame } = await open(page);
		await answer(frame, [...choices]);
		await expectResult(frame, names[result]);
		for (const other of names.filter((_, i) => i !== result))
			await expect(frame.getByText(other)).toBeHidden();
	});
}

test('a changed answer changes the result', async ({ page }) => {
	const { frame } = await open(page);
	await radio(frame, 'Two or three').check();
	await next(frame).click();
	await frame.getByRole('button', { name: 'Back' }).click();
	await answer(frame, [3, 3, 0]);
	await expectResult(frame, 'The Hall table');
});

test('the keyboard alone gets through it', async ({ page }) => {
	const { frame } = await open(page);
	for (const [n, question] of questions.entries()) {
		await radio(frame, question.answers[0]).focus();
		await page.keyboard.press('ArrowDown');
		await expect(radio(frame, question.answers[1])).toBeChecked();
		await next(frame).focus();
		await page.keyboard.press(n === 1 ? 'Space' : 'Enter');
	}
	await expectResult(frame, 'The Fjord table');
});

test('starting over clears every answer, and each event is reported once', async ({ page }) => {
	const { frame } = await open(page);
	await radio(frame, 'It changes').check();
	await expect.poll(() => engagement(frame)).toBe('started;');
	await answer(frame, [2, 2, 2]);
	await expect.poll(() => engagement(frame)).toBe('started;finished;');
	await frame.getByRole('button', { name: 'Start over' }).click();
	await expect(frame.getByRole('heading', { name: /^Question 1/ })).toBeFocused();
	await expect(radio(frame, 'It changes')).not.toBeChecked();
	await expect(next(frame)).toBeDisabled();
	await answer(frame, [0, 0, 0]);
	await expectResult(frame, 'The Nook table');
	await page.waitForTimeout(200);
	expect(await engagement(frame)).toBe('started;finished;');
});

test('the app hears only the event names, and the link the reader opens', async ({ page }) => {
	const { frame, unexpected } = await open(page, [props()], { parent: await appHostScript() });
	await answer(frame, [1, 1, 1]);
	const link = inSlot(frame, '[part="link"]:visible');
	// A button, not an <a href>: the frame never opens a tab itself.
	await expect(link).toHaveRole('button');
	await expect
		.poll(async () => (await bridgeLog(page)).engagements)
		.toEqual(['started', 'finished']);
	const { received } = await bridgeLog(page);
	const sent = JSON.stringify(received);
	for (const word of [...names, ...questions.flatMap((q) => q.answers), 'alder-oak'])
		expect(sent).not.toContain(word);
	await link.click();
	await expect
		.poll(async () => (await bridgeLog(page)).navigations)
		.toEqual(['https://alder-oak.example/1']);
	expect(unexpected).toEqual([]);
});

test('every result’s image is loaded from the start, so a request can’t tell which was reached', async ({
	page
}) => {
	const pixel =
		'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
	const base = props();
	const { frame } = await open(page, [
		{
			...base,
			results: base.results.map((r) => ({ ...r, image: pixel, alt: `${r.title}, above` }))
		}
	]);
	await expect
		.poll(() =>
			inSlot(frame, 'img').evaluateAll((all) =>
				all.map((img) => (img as HTMLImageElement).naturalWidth)
			)
		)
		.toEqual([1, 1, 1, 1]);
	await answer(frame, [1, 1, 1]);
	await expect(frame.getByRole('img', { name: 'The Fjord table, above' })).toBeVisible();
	await expect(frame.getByRole('img')).toHaveCount(1);
});

test('nothing below it moves, from the first question to any result', async ({ page }) => {
	const { frame } = await open(page, [props()], { html: `${slot}<p id="after">After</p>` });
	const top = () =>
		frame.evaluate(() => document.querySelector('p')!.getBoundingClientRect().top + scrollY);
	const before = await top();
	for (const result of [0, 3]) {
		for (const [n, question] of questions.entries()) {
			await radio(frame, question.answers[result]).check();
			expect(Math.abs((await top()) - before), `question ${n + 1}`).toBeLessThan(0.5);
			await next(frame).click();
		}
		await expectResult(frame, names[result]);
		expect(Math.abs((await top()) - before), names[result]).toBeLessThan(0.5);
		await frame.getByRole('button', { name: 'Start over' }).click();
	}
});

test('an answer past the last result isn’t offered', async ({ page }) => {
	const { frame } = await open(page, [props({ results: props().results.slice(0, 2) })]);
	await expect(frame.getByRole('radio')).toHaveCount(2);
	await answer(frame, [1, 1, 0]);
	await expectResult(frame, 'The Fjord table');
});

test('its own words can be in another language', async ({ page }) => {
	const labels = {
		progress: 'Question {n} sur {total}',
		back: 'Retour',
		next: 'Suivant',
		finish: 'Voir le résultat',
		match: 'Pour vous',
		restart: 'Recommencer'
	};
	const { frame } = await open(page, [props({ labels })]);
	await expect(frame.getByRole('heading', { name: /^Question 1 sur 3/ })).toBeVisible();
	for (const [n, word] of ['Suivant', 'Suivant', 'Voir le résultat'].entries()) {
		await radio(frame, questions[n].answers[0]).check();
		if (n > 0) await expect(frame.getByRole('button', { name: 'Retour' })).toBeVisible();
		await frame.getByRole('button', { name: word }).click();
	}
	await expect(frame.getByText('Pour vous').first()).toBeVisible();
	await expect(frame.getByRole('button', { name: 'Recommencer' })).toBeVisible();
});

test('two quizzes in one promotion keep their own answers', async ({ page }) => {
	const { frame } = await open(page, [props(), props()]);
	const [first, second] = [0, 1].map((n) => frame.locator('unicorn-slot').nth(n));
	await first.getByRole('radio', { name: 'Two or three' }).check();
	await second.getByRole('radio', { name: 'It changes' }).check();
	await expect(first.getByRole('radio', { name: 'Two or three' })).toBeChecked();
	await expect(second.getByRole('radio', { name: 'It changes' })).toBeChecked();
});

test('with reduced motion nothing animates', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	const { frame } = await open(page);
	for (const selector of ['.segment', '.step', '.answer']) {
		const duration = await inSlot(frame, selector)
			.first()
			.evaluate((node) => getComputedStyle(node).transitionDuration);
		expect(duration, selector).toBe('0s');
	}
});

test('the shipped runtime mounts it', async ({ page }) => {
	const { frame, unexpected } = await open(page, [props()], { runtime: await shippedRuntime() });
	await answer(frame, [0, 0, 0]);
	await expectResult(frame, 'The Nook table');
	expect(unexpected).toEqual([]);
});
