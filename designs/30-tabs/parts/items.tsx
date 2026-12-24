'use client';

// The design's mock tabs: five things a reader wants to know about one table from an Alder & Oak
// promotion, which one is showing, and the engagement events the component would report. Not part
// of the design.
//
// Each panel is a `richText` prop in the component: markup the promotion sanitizer has cleaned,
// so it may hold bold text, lists and links but never script. Here the panels are JSX.
import { Tabs } from '@base-ui/react/tabs';
import { useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type Scene = 'reading' | 'narrow' | 'reduced' | 'styled';

export const scenes: { value: Scene; label: string }[] = [
	{ value: 'reading', label: 'Reading' },
	{ value: 'narrow', label: 'Narrow pane' },
	{ value: 'reduced', label: 'Reduced motion' },
	{ value: 'styled', label: 'Styled by the designer' }
];

export type Item = { title: string; body: ReactNode };

export const items: Item[] = [
	{
		title: 'Materials',
		body: (
			<>
				<p>
					Solid European oak, <strong>never veneer</strong>, finished by hand with two coats of
					plant-based oil.
				</p>
				<ul className="list-disc ps-5">
					<li>Oak from certified forests in France</li>
					<li>Joints cut and glued, with no visible screws</li>
				</ul>
			</>
		)
	},
	{
		title: 'Sizes',
		body: (
			<>
				<p>All three are 75 cm high and 90 cm deep.</p>
				<ul className="list-disc ps-5">
					<li>160 cm seats six</li>
					<li>200 cm seats eight</li>
					<li>240 cm seats ten</li>
				</ul>
			</>
		)
	},
	{
		title: 'Delivery',
		body: (
			<p>
				Made to order in six to eight weeks. Two people carry it in, fit the legs and take the
				packaging away. <strong>Free on orders over $800.</strong>
			</p>
		)
	},
	{
		title: 'Care',
		body: (
			<p>
				Wipe spills straight away and re-oil once a year. Your table comes with a tin of our oil and
				a cloth.
			</p>
		)
	},
	{
		title: 'Returns & repairs',
		body: (
			<p>
				Send it back within 30 days and we collect it for free. After that we repair any joint for
				life. Read the{' '}
				<a href="#returns" className="font-medium underline underline-offset-4">
					full returns policy
				</a>
				.
			</p>
		)
	}
];

/** The events the component may report (its registry entry's `engagement`). */
export type Engagement = 'switched';

/** Which tab is showing, and the events reported so far. */
export function useTabs() {
	const [scene, setSceneState] = useState<Scene>('reading');
	const [active, setActive] = useState(0);
	const [reported, setReported] = useState<Engagement[]>([]);

	/** The reader chose tab `n`. The first change counts once as `switched`. */
	function choose(n: number) {
		if (n === active) return;
		setActive(n);
		setReported(['switched']);
	}
	/** Shows a scene from the start, on the first tab. */
	function setScene(next: Scene) {
		setSceneState(next);
		setActive(0);
		setReported([]);
	}

	return {
		scene,
		setScene,
		active,
		choose,
		reported,
		styled: scene === 'styled',
		still: scene === 'reduced',
		narrow: scene === 'narrow'
	};
}

/**
 * Every panel in the same grid cell, only the active one visible, so the component is always as
 * tall as its longest panel and the promotion never jumps when the reader changes tab.
 */
export function Panels({
	items: shown,
	active,
	still,
	className
}: {
	items: Item[];
	active: number;
	still: boolean;
	className?: string;
}) {
	return (
		<div className="grid min-w-0">
			{shown.map((item, i) => (
				<Tabs.Panel
					key={item.title}
					value={i}
					keepMounted
					data-part="panel"
					render={({ hidden: _hidden, ...props }) => <div {...props} />}
					className={cn(
						'flex min-w-0 flex-col gap-2 text-sm leading-relaxed [grid-area:1/1]',
						'rounded-sm outline-offset-4 focus-visible:outline-2 focus-visible:outline-current',
						!still && 'transition-opacity duration-150',
						i === active ? 'opacity-100' : 'invisible opacity-0',
						className
					)}
				>
					{item.body}
				</Tabs.Panel>
			))}
		</div>
	);
}
