'use client';

// 31 Quiz · Option 3: All on one page
//
// Every question in view at once, answers as short pills, and the result in a box under them that
// fills in after the last answer. Readers see how short it is, and can change one answer and
// watch the result change. Best for two or three quick questions.
//
// Mobbin references (researched through the Mobbin MCP):
// - Patreon — https://mobbin.com/screens/a9f5c3a1-d4b0-4266-9546-d23cc1a5c9c3
//   Taken: several headed groups of outlined pills on one page, the chosen ones solid black.
// - Cosmos — https://mobbin.com/screens/526d39a3-4416-4756-88df-5aedc49d8f99
//   Taken: a count of the answers so far at the bottom, "3 / 3".
// - Hims — https://mobbin.com/screens/6ad7b868-2243-49ad-8510-8249fa532447
//   Taken: the reader's answers still in view as pills right above the product they led to.
import { Controls } from '@/designs/22-template-gallery/parts/controls';
import { cn } from '@/lib/utils';
import { Page, Promotion, Spec, sharedNotes, sharedProps } from './parts/promotion';
import {
	ResultCard,
	Step,
	colours,
	match,
	questions,
	results,
	scenes,
	title,
	useQuiz
} from './parts/quiz';

export default function AllOnOnePage() {
	const quiz = useQuiz();
	const { scene, setScene, answers, result, styled, still } = quiz;
	const answered = answers.filter((a) => a !== null).length;

	function choose(question: number, choice: number) {
		if (match(quiz.answer(question, choice)) !== null) quiz.report('finished');
	}
	/** Clears the answers and returns to the first question, since the button goes away. */
	function startOver() {
		quiz.startOver();
		document.querySelector<HTMLInputElement>('[name="pills-0"]')?.focus();
	}

	return (
		<>
			<Controls value={scene} onChange={setScene} views={scenes} />
			<Page
				narrow={quiz.narrow}
				reported={quiz.reported}
				promotion={
					<Promotion styled={styled}>
						<section
							aria-label={title}
							style={colours(styled)}
							className="@container flex flex-col gap-5 px-6 text-(--quiz-color)"
						>
							<h2 className={cn('text-lg font-semibold', styled && 'font-normal')}>{title}</h2>
							{questions.map((q, i) => (
								<fieldset key={q.text} data-part="question" className="min-w-0">
									<legend className="mb-2 text-sm font-medium">{q.text}</legend>
									<div className="flex flex-wrap gap-2">
										{q.answers.map((text, n) => (
											<label
												key={text}
												data-part="answer"
												className={cn(
													'relative inline-flex min-h-11 cursor-pointer items-center rounded-full border border-(--quiz-line) px-4 text-sm not-has-checked:hover:border-(--quiz-accent)',
													'has-checked:border-(--quiz-accent) has-checked:bg-(--quiz-accent) has-checked:text-(--quiz-on-accent)',
													'outline-offset-2 has-focus-visible:outline-2 has-focus-visible:outline-(--quiz-accent)',
													styled && 'rounded-none',
													!still && 'transition-colors duration-150'
												)}
											>
												<input
													type="radio"
													name={`pills-${i}`}
													checked={answers[i] === n}
													onChange={() => choose(i, n)}
													className="absolute inset-0 cursor-pointer opacity-0"
												/>
												{text}
											</label>
										))}
									</div>
								</fieldset>
							))}
							<output className="sr-only">
								{result === null ? '' : `Your match: ${results[result]!.title}`}
							</output>
							<div className="grid min-w-0">
								<Step shown={result === null} still={still} className="flex">
									<div
										data-part="waiting"
										className={cn(
											'grid flex-1 place-items-center rounded-lg border border-dashed border-(--quiz-line) p-4 text-center text-sm text-(--quiz-muted)',
											styled && 'rounded-none'
										)}
									>
										<p>
											Your match appears here
											<br />
											{answered} of {questions.length} answered
										</p>
									</div>
								</Step>
								{results.map((r, i) => (
									<Step key={r.title} shown={result === i} still={still}>
										<ResultCard
											result={i}
											layout="beside"
											styled={styled}
											onStartOver={startOver}
										/>
									</Step>
								))}
							</div>
						</section>
					</Promotion>
				}
				spec={
					<Spec
						summary="Every question in view, answers as pills. The result fills in below after the last answer and follows any change."
						props={sharedProps(4, 30)}
						properties={[
							{ name: '--quiz-color', note: 'the text' },
							{ name: '--quiz-muted', note: 'quieter text' },
							{ name: '--quiz-line', note: 'pill borders and the empty box' },
							{ name: '--quiz-accent', note: 'the chosen pills and button' },
							{ name: '--quiz-on-accent', note: 'text on them' },
							{ name: '--quiz-soft', note: 'behind the result' },
							{ name: '--quiz-radius', note: 'corners' },
							{ name: '--quiz-font', note: 'all its text' }
						]}
						parts={[
							{ name: 'question', note: 'a question and its pills' },
							{ name: 'answer', note: 'one pill' },
							{ name: 'waiting', note: 'the box before there is a result' },
							{ name: 'result', note: 'the result' },
							{ name: 'link', note: 'the result’s link' }
						]}
						css={`
							unicorn-slot {
								--quiz-color: #052e16;
								--quiz-accent: #92400e;
								--quiz-soft: #eae0cd;
								--quiz-radius: 0;
								--quiz-font: Georgia, serif;
							}
						`}
						notes={[
							{
								label: 'Screen readers and keyboard',
								text: 'Each question is a group of radio buttons: Tab moves between questions, the arrow keys choose. The result is read out when it appears and each time it changes, and focus stays put.'
							},
							{
								label: 'Narrow panes and height',
								text: 'Pills wrap onto more lines, so the quiz gets tall on a phone and the result can be below the screen. Its space is kept from the start, so nothing below it moves.'
							},
							{
								label: 'Motion',
								text: 'The result fades in. With reduced motion it appears at once.'
							},
							...sharedNotes
						]}
					/>
				}
			/>
		</>
	);
}
