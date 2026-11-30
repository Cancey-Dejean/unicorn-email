'use client';

// The design's mock accordion: four questions from an Alder & Oak promotion, which are open, and
// the engagement events the component would report. Not part of the design.
//
// Each answer is a `richText` prop in the component: markup the promotion sanitizer has cleaned,
// so it may hold bold text, lists and links but never script. Here the answers are JSX.
import { useState, type ReactNode } from 'react';

export type Scene = 'reading' | 'narrow' | 'reduced' | 'styled';

export const scenes: { value: Scene; label: string }[] = [
	{ value: 'reading', label: 'Reading' },
	{ value: 'narrow', label: 'Narrow pane' },
	{ value: 'reduced', label: 'Reduced motion' },
	{ value: 'styled', label: 'Styled by the designer' }
];

export type Item = { title: string; body: ReactNode };

/** What a link in an answer looks like: the designer's own link, as in their HTML. */
function AnswerLink({ children }: { children: ReactNode }) {
	return (
		<a href="#answer" className="font-medium underline underline-offset-4">
			{children}
		</a>
	);
}

export const items: Item[] = [
	{
		title: 'How long does a made-to-order piece take?',
		body: (
			<p>
				Six to eight weeks from your order. We send a photo from the workshop when your piece is
				finished, <strong>before it ships</strong>.
			</p>
		)
	},
	{
		title: 'What does delivery cost?',
		body: (
			<>
				<p>Free on orders over $800. Otherwise:</p>
				<ul className="list-disc ps-5">
					<li>$45 for a chair or bench</li>
					<li>$120 for a table, desk or sideboard</li>
				</ul>
				<p>Two people carry it in and take the packaging away.</p>
			</>
		)
	},
	{
		title: 'Can I return a made-to-order piece?',
		body: (
			<p>
				Yes, within 30 days, in the condition it arrived. We collect it for free. Read the{' '}
				<AnswerLink>full returns policy</AnswerLink>.
			</p>
		)
	},
	{
		title: 'How do I look after oiled oak?',
		body: (
			<p>
				Wipe spills straight away and re-oil once a year. Every piece comes with a tin of our oil
				and a cloth.
			</p>
		)
	}
];

/** The events the component may report (its registry entry's `engagement`). */
export type Engagement = 'expanded';

/**
 * Which answers are open, and the events reported so far. `single` keeps one open at a time, as
 * the `allowMultiple` prop set to false would.
 */
export function useAccordion({ single }: { single: boolean }) {
	const [scene, setSceneState] = useState<Scene>('reading');
	const [open, setOpen] = useState<number[]>([0]);
	const [reported, setReported] = useState<Engagement[]>([]);

	/** Opens or closes answer `n`. The reader opening one counts once as `expanded`. */
	function toggle(n: number, isOpen: boolean) {
		if (isOpen && !open.includes(n)) {
			setReported((r) => (r.includes('expanded') ? r : [...r, 'expanded']));
			setOpen(single ? [n] : [...open, n]);
		}
		if (!isOpen && open.includes(n)) setOpen(open.filter((i) => i !== n));
	}
	/** Shows a scene from the start, with the first answer open (`openFirst`). */
	function setScene(next: Scene) {
		setSceneState(next);
		setOpen([0]);
		setReported([]);
	}

	return {
		scene,
		setScene,
		open,
		toggle,
		reported,
		styled: scene === 'styled',
		still: scene === 'reduced',
		narrow: scene === 'narrow'
	};
}
