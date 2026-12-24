'use client';

// The design's mock quiz: three questions from an Alder & Oak promotion that match the reader to
// one of four tables, the answers so far, and the engagement events the component would report.
// Not part of the design.
//
// Answers go by position: the first answer of every question points to the first result, the
// second to the second. The designer sets no scores, and the props stay within the registry's
// nesting limit (`propLimits.depth`), which a list of answer objects would break.
import { useState, type CSSProperties, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { cn } from '@/lib/utils';
import { TableDrawing } from './drawings';

export type Scene = 'reading' | 'narrow' | 'reduced' | 'styled';

export const scenes: { value: Scene; label: string }[] = [
	{ value: 'reading', label: 'Reading' },
	{ value: 'narrow', label: 'Narrow pane' },
	{ value: 'reduced', label: 'Reduced motion' },
	{ value: 'styled', label: 'Styled by the designer' }
];

export const title = 'Which table suits you?';

export const questions: { text: string; answers: string[] }[] = [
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

export type Result = { title: string; text: string; alt: string; linkText: string };

export const results: Result[] = [
	{
		title: 'The Nook table',
		text: 'A round top on one central leg, so chairs fit anywhere. Seats four at a squeeze. $980, now $686.',
		alt: 'The Nook table from above, round, with three chairs',
		linkText: 'See the Nook'
	},
	{
		title: 'The Fjord table',
		text: 'Our best seller. Solid oak with soft corners, and room for six every night. $1,400, now $980.',
		alt: 'The Fjord table from above, a rectangle with six chairs',
		linkText: 'See the Fjord'
	},
	{
		title: 'The Larch table',
		text: 'Seats four on a Tuesday and eight on a Sunday. The extra leaf stores under the top. $1,650, now $1,155.',
		alt: 'The Larch table from above, with its extra leaf pulled out',
		linkText: 'See the Larch'
	},
	{
		title: 'The Hall table',
		text: 'Three metres of oak on trestle legs, for ten people and all the dishes. $2,400, now $1,680.',
		alt: 'The Hall table from above, long and narrow, with ten chairs',
		linkText: 'See the Hall'
	}
];

/** The events the component may report (its registry entry's `engagement`). */
export type Engagement = 'started' | 'finished';

/**
 * Which result the answers point to: the one chosen most often, and in a tie the one whose answer
 * came earliest, so the designer puts the question that matters most first.
 */
export function match(answers: readonly (number | null)[]): number | null {
	if (answers.some((a) => a === null)) return null;
	const chosen = answers as readonly number[];
	const votes = (result: number) => chosen.filter((a) => a === result).length;
	return chosen.reduce((best, a) => (votes(a) > votes(best) ? a : best));
}

/** The id of a step's heading: a question by its number, then the result. */
export const headingId = (step: number) => `quiz-step-${step}`;

const unanswered = (): (number | null)[] => questions.map(() => null);

/** The answers, which step is showing, and the events reported so far. */
export function useQuiz() {
	const [scene, setSceneState] = useState<Scene>('reading');
	const [answers, setAnswers] = useState(unanswered);
	const [step, setStep] = useState(0);
	const [reported, setReported] = useState<Engagement[]>([]);
	const report = (event: Engagement) =>
		setReported((was) => (was.includes(event) ? was : [...was, event]));

	/** The reader answered `question`. Each event counts once, however often they start over. */
	function answer(question: number, choice: number) {
		const next = answers.map((a, i) => (i === question ? choice : a));
		setAnswers(next);
		report('started');
		return next;
	}
	/** Shows a step and moves focus to its heading, so a screen reader reads it out. */
	function go(next: number) {
		flushSync(() => {
			setStep(next);
			if (next === questions.length) report('finished');
		});
		document.getElementById(headingId(next))?.focus();
	}
	function startOver() {
		setAnswers(unanswered());
		go(0);
	}
	/** Shows a scene from the start, with nothing answered. */
	function setScene(next: Scene) {
		setSceneState(next);
		setAnswers(unanswered());
		setStep(0);
		setReported([]);
	}

	return {
		scene,
		setScene,
		answers,
		answer,
		step,
		go,
		report,
		startOver,
		result: match(answers),
		reported,
		styled: scene === 'styled',
		still: scene === 'reduced',
		narrow: scene === 'narrow'
	};
}

/** The component's colours, as the custom properties a designer would set. */
export const colours = (styled: boolean) =>
	(styled
		? {
				'--quiz-color': '#052e16',
				'--quiz-muted': '#3f5a49',
				'--quiz-line': '#052e1666',
				'--quiz-accent': '#92400e',
				'--quiz-on-accent': '#ffffff',
				'--quiz-soft': '#eae0cd'
			}
		: {
				'--quiz-color': '#1c1917',
				'--quiz-muted': '#57534e',
				'--quiz-line': '#d6d3d1',
				'--quiz-accent': '#1c1917',
				'--quiz-on-accent': '#ffffff',
				'--quiz-soft': '#f5f5f4'
			}) as CSSProperties;

export const focusRing =
	'outline-offset-2 focus-visible:outline-2 focus-visible:outline-(--quiz-accent)';

/**
 * One step of the quiz. Every step shares a grid cell with only the current one visible, so the
 * quiz is always as tall as its tallest step and the promotion never jumps.
 */
export function Step({
	shown,
	still,
	className,
	children
}: {
	shown: boolean;
	still: boolean;
	className?: string;
	children: ReactNode;
}) {
	return (
		<div
			inert={!shown}
			className={cn(
				'min-w-0 [grid-area:1/1]',
				!still && 'transition-opacity duration-200',
				shown ? 'opacity-100' : 'invisible opacity-0',
				className
			)}
		>
			{children}
		</div>
	);
}

/** A result: its picture, name, a sentence or two and a link. `beside` puts the picture first. */
export function ResultCard({
	result,
	id,
	layout,
	styled,
	onStartOver
}: {
	result: number;
	id?: string;
	layout: 'beside' | 'above';
	styled: boolean;
	onStartOver: () => void;
}) {
	const shown = results[result]!;
	return (
		<div
			data-part="result"
			className={cn(
				'flex h-full flex-col gap-4 rounded-lg bg-(--quiz-soft) p-4',
				layout === 'beside' && '@md:flex-row @md:gap-5',
				styled && 'rounded-none'
			)}
		>
			<figure
				className={cn(
					'relative rounded-md bg-white/70',
					layout === 'beside'
						? 'min-h-28 flex-1 @md:min-h-36 @md:max-w-52'
						: 'min-h-32 flex-1 @md:min-h-44',
					styled && 'rounded-none'
				)}
			>
				<TableDrawing table={result} chairs className="absolute inset-0 size-full p-3" />
				<figcaption className="sr-only">{shown.alt}</figcaption>
			</figure>
			<div
				className={cn(
					'flex min-w-0 flex-col items-start gap-1.5 text-start',
					layout === 'beside' && '@md:flex-1 @md:justify-center'
				)}
			>
				<p className="text-xs font-medium text-(--quiz-muted)">Your match</p>
				<h3
					id={id}
					tabIndex={-1}
					className={cn('text-lg leading-snug font-semibold outline-none', styled && 'font-normal')}
				>
					{shown.title}
				</h3>
				<p className="text-sm leading-relaxed text-(--quiz-muted)">{shown.text}</p>
				<div className="flex flex-wrap items-center gap-x-4">
					<a
						href="#result"
						data-part="link"
						className={cn(
							'mt-1.5 inline-flex min-h-11 items-center rounded-md bg-(--quiz-accent) px-4 text-sm font-medium text-(--quiz-on-accent)',
							styled && 'rounded-none',
							focusRing
						)}
					>
						{shown.linkText}
					</a>
					<TextButton onClick={onStartOver} className="mt-1.5">
						Start over
					</TextButton>
				</div>
			</div>
		</div>
	);
}

export function TextButton({
	onClick,
	className,
	children
}: {
	onClick: () => void;
	className?: string;
	children: ReactNode;
}) {
	return (
		<button
			type="button"
			onClick={onClick}
			className={cn(
				'min-h-11 cursor-pointer rounded-sm text-sm font-medium underline underline-offset-4',
				focusRing,
				className
			)}
		>
			{children}
		</button>
	);
}
