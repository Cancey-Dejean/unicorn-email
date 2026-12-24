'use client';

// 31 Quiz · Option 1: One question at a time
//
// One question with its answers as full-width rows, a bar in segments above it, and Back and Next
// under it. Nothing moves until the reader presses Next, so a wrong tap costs nothing. It needs no
// pictures and has the most room for long answers.
//
// Mobbin references (researched through the Mobbin MCP):
// - Calm Sleep — https://mobbin.com/screens/54b48274-453e-4f41-af46-17445bf27172
//   Taken: answers as full-width rows with a round mark at the end, the chosen one outlined and
//   ticked, and Next under them.
// - SKIMS — https://mobbin.com/screens/504fbea0-a4bc-4dfa-a159-206ed4012e1a
//   Taken: a bar with one segment for each question, and Continue greyed out until one is chosen.
// - Speechify — https://mobbin.com/screens/7098210e-e083-4635-badd-e77692e3474c
//   Taken: "Question 2 of 10" in small grey type over the question.
// - Amazon Shopping — https://mobbin.com/screens/8a76bb41-a051-4605-af80-1474aaba217c
//   Taken: the result in place of the questions, with a quiet link to take the quiz again.
import { CheckIcon } from 'lucide-react';
import { Controls } from '@/designs/22-template-gallery/parts/controls';
import { cn } from '@/lib/utils';
import { Page, Promotion, Spec, sharedNotes, sharedProps } from './parts/promotion';
import {
	ResultCard,
	Step,
	TextButton,
	colours,
	focusRing,
	headingId,
	questions,
	scenes,
	title,
	useQuiz
} from './parts/quiz';

export default function OneQuestionAtATime() {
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
							className="@container flex flex-col gap-4 px-6 text-(--quiz-color)"
						>
							<h2 className={cn('text-lg font-semibold', styled && 'font-normal')}>{title}</h2>
							<div aria-hidden data-part="progress" className="flex gap-1.5">
								{questions.map((q, i) => (
									<span
										key={q.text}
										className={cn(
											'h-1 flex-1 rounded-full bg-(--quiz-line)',
											i <= step && 'bg-(--quiz-accent)',
											!still && 'transition-colors duration-200'
										)}
									/>
								))}
							</div>
							<div className="grid min-w-0">
								{questions.map((q, i) => (
									<Step key={q.text} shown={step === i} still={still} className="flex flex-col">
										<fieldset data-part="question" className="flex min-w-0 flex-col gap-2">
											<legend className="mb-3">
												<span
													id={headingId(i)}
													tabIndex={-1}
													className="flex flex-col gap-1 outline-none"
												>
													<span className="text-xs text-(--quiz-muted)">
														Question {i + 1} of {questions.length}
														<span className="sr-only">: </span>
													</span>
													<span className="text-base font-medium">{q.text}</span>
												</span>
											</legend>
											{q.answers.map((text, n) => (
												<label
													key={text}
													data-part="answer"
													className={cn(
														'group relative flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-lg border border-(--quiz-line) px-4 py-2.5 text-sm hover:border-(--quiz-accent)',
														'has-checked:border-(--quiz-accent) has-checked:bg-(--quiz-soft) has-checked:font-medium',
														'outline-offset-2 has-focus-visible:outline-2 has-focus-visible:outline-(--quiz-accent)',
														styled && 'rounded-none',
														!still && 'transition-colors duration-150'
													)}
												>
													<input
														type="radio"
														name={`rows-${i}`}
														checked={answers[i] === n}
														onChange={() => answer(i, n)}
														className="absolute inset-0 cursor-pointer opacity-0"
													/>
													{text}
													<span
														aria-hidden
														className="grid size-5 shrink-0 place-items-center rounded-full border border-(--quiz-line) text-transparent group-has-checked:border-(--quiz-accent) group-has-checked:bg-(--quiz-accent) group-has-checked:text-(--quiz-on-accent)"
													>
														<CheckIcon className="size-3" strokeWidth={3} />
													</span>
												</label>
											))}
										</fieldset>
										<div className="mt-auto flex items-center justify-between pt-4">
											{i > 0 ? <TextButton onClick={() => go(i - 1)}>Back</TextButton> : <span />}
											<button
												type="button"
												data-part="next"
												disabled={answers[i] === null}
												onClick={() => go(i + 1)}
												className={cn(
													'min-h-11 cursor-pointer rounded-md bg-(--quiz-accent) px-5 text-sm font-medium text-(--quiz-on-accent) disabled:cursor-not-allowed disabled:bg-(--quiz-soft) disabled:text-(--quiz-muted)',
													styled && 'rounded-none',
													focusRing
												)}
											>
												{i === questions.length - 1 ? 'See your match' : 'Next'}
											</button>
										</div>
									</Step>
								))}
								<Step shown={step === questions.length} still={still}>
									<ResultCard
										result={result ?? 0}
										id={headingId(questions.length)}
										layout="beside"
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
						summary="One question at a time, answers as full-width rows. The reader chooses, then presses Next."
						props={sharedProps(6, 60)}
						properties={[
							{ name: '--quiz-color', note: 'the text' },
							{ name: '--quiz-muted', note: 'smaller, quieter text' },
							{ name: '--quiz-line', note: 'borders and the rest of the bar' },
							{ name: '--quiz-accent', note: 'the bar, chosen answer and buttons' },
							{ name: '--quiz-on-accent', note: 'text on the buttons' },
							{ name: '--quiz-soft', note: 'behind the chosen answer and the result' },
							{ name: '--quiz-radius', note: 'corners' },
							{ name: '--quiz-font', note: 'all its text' }
						]}
						parts={[
							{ name: 'progress', note: 'the bar' },
							{ name: 'question', note: 'a question and its answers' },
							{ name: 'answer', note: 'one row' },
							{ name: 'next', note: 'the Next button' },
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
								text: 'Each question is a group of radio buttons: the arrow keys choose, and Next moves on. The next question, and then the result, takes focus and is read out. Back keeps every answer.'
							},
							{
								label: 'Narrow panes and height',
								text: 'Rows stay full width, and the result’s picture moves above its text. The quiz is always as tall as its tallest step, so nothing below it moves.'
							},
							{
								label: 'Motion',
								text: 'Questions fade from one to the next and the bar fills. With reduced motion both change at once.'
							},
							...sharedNotes
						]}
					/>
				}
			/>
		</>
	);
}
