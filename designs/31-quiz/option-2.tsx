'use client';

// 31 Quiz · Option 2: Picture cards
//
// One question at a time, each answer a card with a picture. One tap chooses and moves on, so
// three questions take three taps. The most inviting, but the designer has to supply a picture
// for every answer.
//
// Mobbin references (researched through the Mobbin MCP):
// - Amazon Shopping — https://mobbin.com/screens/a332d434-2e2e-4ceb-b34f-cff2ca6c3e08
//   Taken: four outlined cards, two by two, each a simple drawing over its name, with "1 / 8" and
//   a thin line above the question.
// - Tock — https://mobbin.com/screens/3e78187d-72b8-4844-aec3-6df3287e079b
//   Taken: plain line drawings in one style, so the answers read as a set.
// - Shop — https://mobbin.com/screens/743d9c5b-419a-44aa-9639-89978655e843
//   Taken: "Tap one": the tap itself is the answer, with no button to confirm it.
// - Warby Parker — https://mobbin.com/screens/76f48f23-f647-4d14-838e-6d60b7199428
//   Taken: the result as one large picture of the product with its name under it.
import { ArrowLeftIcon } from 'lucide-react';
import { Controls } from '@/designs/22-template-gallery/parts/controls';
import { cn } from '@/lib/utils';
import { AnswerDrawing } from './parts/drawings';
import { Page, Promotion, Spec, sharedNotes, sharedProps } from './parts/promotion';
import {
	ResultCard,
	Step,
	colours,
	focusRing,
	headingId,
	questions,
	scenes,
	title,
	useQuiz
} from './parts/quiz';

export default function PictureCards() {
	const quiz = useQuiz();
	const { scene, setScene, answers, answer, step, go, startOver, result, styled, still } = quiz;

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
							className="@container flex flex-col gap-3 px-6 text-(--quiz-color)"
						>
							<div aria-hidden data-part="progress" className="h-0.5 bg-(--quiz-line)">
								<div
									className={cn(
										'h-full origin-left bg-(--quiz-accent)',
										!still && 'transition-transform duration-300 ease-out'
									)}
									style={{ transform: `scaleX(${step / questions.length})` }}
								/>
							</div>
							<div className="grid min-w-0">
								{questions.map((q, i) => (
									<Step
										key={q.text}
										shown={step === i}
										still={still}
										className="flex flex-col gap-3"
									>
										<div className="flex min-h-11 items-center justify-between gap-4 text-xs text-(--quiz-muted)">
											{i > 0 ? (
												<button
													type="button"
													onClick={() => go(i - 1)}
													className={cn(
														'-ms-1 inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-sm px-1 text-sm font-medium text-(--quiz-color)',
														focusRing
													)}
												>
													<ArrowLeftIcon aria-hidden className="size-4" /> Back
												</button>
											) : (
												<span className="text-sm">{title}</span>
											)}
											<span aria-hidden>
												{i + 1} / {questions.length}
											</span>
										</div>
										<h3
											id={headingId(i)}
											tabIndex={-1}
											className={cn(
												'text-center text-lg font-semibold text-balance outline-none',
												styled && 'font-normal'
											)}
										>
											<span className="sr-only">
												Question {i + 1} of {questions.length}:{' '}
											</span>
											{q.text}
										</h3>
										<ul data-part="question" className="grid flex-1 grid-cols-2 gap-3">
											{q.answers.map((text, n) => (
												<li key={text} className="flex">
													<button
														type="button"
														data-part="answer"
														aria-pressed={answers[i] === n}
														onClick={(event) => {
															// The second click of a double click would answer the next question too.
															if (event.detail > 1) return;
															answer(i, n);
															go(i + 1);
														}}
														className={cn(
															'flex w-full cursor-pointer flex-col overflow-hidden rounded-lg border border-(--quiz-line) hover:border-(--quiz-muted)',
															'aria-pressed:border-(--quiz-accent) aria-pressed:ring-1 aria-pressed:ring-(--quiz-accent)',
															styled && 'rounded-none',
															!still && 'transition-colors duration-150',
															focusRing
														)}
													>
														<span className="grid w-full flex-1 place-items-center bg-(--quiz-soft) p-2 @md:p-3">
															<AnswerDrawing
																question={i}
																answer={n}
																className="h-20 w-full @md:h-24"
															/>
														</span>
														<span className="flex min-h-11 w-full items-center justify-center px-2 py-1.5 text-sm font-medium">
															{text}
														</span>
													</button>
												</li>
											))}
										</ul>
									</Step>
								))}
								<Step shown={step === questions.length} still={still}>
									<ResultCard
										result={result ?? 0}
										id={headingId(questions.length)}
										layout="above"
										styled={styled}
										onStartOver={startOver}
									/>
								</Step>
							</div>
						</section>
					</Promotion>
				}
				spec={
					<Spec
						summary="Each answer is a card with a picture. One tap chooses it and moves to the next question."
						props={[
							...sharedProps(6, 30),
							{
								name: 'questions[].pictures',
								type: 'list of images',
								note: 'One for each answer, in the same order. Decoration only: the answer’s words sit under it, so it takes no alt text.'
							}
						]}
						properties={[
							{ name: '--quiz-color', note: 'the text' },
							{ name: '--quiz-muted', note: 'the count and quieter text' },
							{ name: '--quiz-line', note: 'card borders and the rest of the line' },
							{ name: '--quiz-accent', note: 'the line, chosen card and button' },
							{ name: '--quiz-on-accent', note: 'text on the button' },
							{ name: '--quiz-soft', note: 'behind the pictures and the result' },
							{ name: '--quiz-radius', note: 'corners' },
							{ name: '--quiz-font', note: 'all its text' }
						]}
						parts={[
							{ name: 'progress', note: 'the line at the top' },
							{ name: 'question', note: 'the cards of one question' },
							{ name: 'answer', note: 'one card' },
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
								text: 'Each card is a button: Tab moves between them, Enter or Space chooses. The next question, and then the result, takes focus and is read out with its number.'
							},
							{
								label: 'Narrow panes and height',
								text: 'Always two by two, with smaller pictures on a narrow pane. The quiz is always as tall as its tallest step, so nothing below it moves.'
							},
							{
								label: 'Changing an answer',
								text: 'A tap can’t be taken back before the quiz moves on. Back returns to the question with the earlier answer marked.'
							},
							{
								label: 'Motion',
								text: 'Questions fade from one to the next and the line grows. With reduced motion both change at once.'
							},
							...sharedNotes
						]}
					/>
				}
			/>
		</>
	);
}
