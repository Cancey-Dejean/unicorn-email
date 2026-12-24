'use client';

// The design's mock before-and-after slider: the two pictures, how much of the second one shows,
// and the engagement event the component would report. Not part of the design.
import {
	useState,
	type ComponentProps,
	type CSSProperties,
	type KeyboardEvent,
	type ReactNode
} from 'react';
import { cn } from '@/lib/utils';
import { TablePicture } from './drawings';

export type Scene = 'reading' | 'narrow' | 'reduced' | 'styled';

export const scenes: { value: Scene; label: string }[] = [
	{ value: 'reading', label: 'Reading' },
	{ value: 'narrow', label: 'Narrow pane' },
	{ value: 'reduced', label: 'Reduced motion' },
	{ value: 'styled', label: 'Styled by the designer' }
];

export const title = 'Fourteen years of dinners, two weeks with us';

export type Side = 'before' | 'after';

export const sides: Record<Side, { label: string; alt: string; text: string }> = {
	before: {
		label: 'Before',
		alt: 'An oak table gone grey, with ring marks, scratches and a missing corner',
		text: 'Ring marks, scratches and a broken corner.'
	},
	after: {
		label: 'After',
		alt: 'The same table in warm, even oak with its corner mended and a plant on top',
		text: 'Mended, sanded and finished in hard wax oil.'
	}
};

/** The event the component may report (its registry entry's `engagement`). */
export type Engagement = 'compared';

/** How much of the after picture shows, from 0 to 100, and the event reported so far. */
export function useCompare(start = 50) {
	const [scene, setSceneState] = useState<Scene>('reading');
	const [shown, setShown] = useState(start);
	const [reported, setReported] = useState<Engagement[]>([]);

	function show(next: number) {
		setShown(Math.min(100, Math.max(0, next)));
		setReported(['compared']);
	}
	/** Shows a scene from the start. */
	function setScene(next: Scene) {
		setSceneState(next);
		setShown(start);
		setReported([]);
	}
	return {
		scene,
		setScene,
		shown,
		show,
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
				'--compare-color': '#052e16',
				'--compare-muted': '#3f5a49',
				'--compare-accent': '#92400e',
				'--compare-on-accent': '#ffffff',
				'--compare-soft': '#e0d5bd'
			}
		: {
				'--compare-color': '#1c1917',
				'--compare-muted': '#57534e',
				'--compare-accent': '#1c1917',
				'--compare-on-accent': '#ffffff',
				'--compare-soft': '#e7e5e4'
			}) as CSSProperties;

/** The title and whatever the option puts under it. */
export function Frame({ styled, children }: { styled: boolean; children: ReactNode }) {
	return (
		<section
			aria-label={title}
			style={colours(styled)}
			className="@container flex flex-col gap-3 px-6 text-(--compare-color)"
		>
			<h2
				className={cn('text-lg leading-snug font-semibold text-balance', styled && 'font-normal')}
			>
				{title}
			</h2>
			{children}
		</section>
	);
}

/** One picture, filling the frame. */
export function Picture({
	side,
	className,
	style,
	children,
	hidden
}: {
	side: Side;
	className?: string;
	style?: CSSProperties;
	children?: ReactNode;
	hidden?: boolean;
}) {
	return (
		<figure
			data-part="image"
			aria-hidden={hidden}
			style={style}
			className={cn('absolute inset-0', className)}
		>
			<TablePicture side={side} className="size-full" />
			<figcaption className="sr-only">{sides[side].alt}</figcaption>
			{children}
		</figure>
	);
}

/** Cuts a picture at the divider. After is to the right of it, before to the left. */
export const cut = (side: Side, shown: number): CSSProperties => ({
	clipPath: side === 'after' ? `inset(0 0 0 ${100 - shown}%)` : `inset(0 ${shown}% 0 0)`
});

/**
 * A native range input whose value is where the divider stands. The arrow keys move it by 5, since
 * the browser's 1 would take fifty presses to reach an end.
 */
export function Range({
	shown,
	show,
	...rest
}: { shown: number; show: (next: number) => void } & Omit<ComponentProps<'input'>, 'value'>) {
	const at = 100 - shown;
	function step(event: KeyboardEvent) {
		const by = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5 }[event.key];
		if (by === undefined) return;
		event.preventDefault();
		show(100 - (at + by));
	}
	return (
		<input
			type="range"
			dir="ltr"
			min={0}
			max={100}
			value={at}
			aria-label={title}
			aria-valuetext={`${at}% ${sides.before.label}, ${shown}% ${sides.after.label}`}
			onChange={(event) => show(100 - Number(event.target.value))}
			onKeyDown={step}
			{...rest}
		/>
	);
}
