'use client';

// The design's mock carousel: five slides from an Alder & Oak promotion, which slide is showing,
// and the engagement events the component would report. Not part of the design.
import { useState } from 'react';

export type Scene = 'browsing' | 'narrow' | 'reduced' | 'styled';

export const scenes: { value: Scene; label: string }[] = [
	{ value: 'browsing', label: 'Browsing' },
	{ value: 'narrow', label: 'Narrow pane' },
	{ value: 'reduced', label: 'Reduced motion' },
	{ value: 'styled', label: 'Styled by the designer' }
];

export type Slide = {
	title: string;
	caption: string;
	alt: string;
	linkText: string;
	/** Stands in for the slide's image, which in the app is an uploaded asset. */
	art: string;
	styledArt: string;
};

export const slides: Slide[] = [
	{
		title: 'The Fellside dining table',
		caption: 'Solid oak, seats eight. $2,400, now $1,680.',
		alt: 'A long oak dining table in a bright kitchen, set for dinner',
		linkText: 'See the table',
		art: 'from-amber-100 to-orange-300',
		styledArt: 'from-emerald-700 to-emerald-950'
	},
	{
		title: 'The Larch writing desk',
		caption: 'Walnut with a leather inlay. $1,650, now $1,155.',
		alt: 'A walnut writing desk with two drawers under a window',
		linkText: 'See the desk',
		art: 'from-stone-300 to-amber-800',
		styledArt: 'from-emerald-800 to-stone-900'
	},
	{
		title: 'The Ash hall bench',
		caption: 'Pale ash with a woven seat. $780, now $546.',
		alt: 'A pale ash bench with a woven seat in a hallway',
		linkText: 'See the bench',
		art: 'from-yellow-50 to-stone-300',
		styledArt: 'from-teal-700 to-emerald-950'
	},
	{
		title: 'The Kinver sideboard',
		caption: 'Oak with brass handles. $2,100, now $1,470.',
		alt: 'A low oak sideboard with brass handles against a green wall',
		linkText: 'See the sideboard',
		art: 'from-orange-200 to-rose-400',
		styledArt: 'from-lime-800 to-emerald-950'
	},
	{
		title: 'A pair of Ely chairs',
		caption: 'Walnut, steam-bent backs. $960, now $672.',
		alt: 'Two walnut chairs with curved backs side by side',
		linkText: 'See the chairs',
		art: 'from-amber-700 to-stone-900',
		styledArt: 'from-emerald-900 to-black'
	}
];

/** The events the component may report (its registry entry's `engagement`). */
export type Engagement = 'browsed' | 'opened';

/** Which slide shows, and the events reported so far, each once. */
export function useCarousel() {
	const [scene, setSceneState] = useState<Scene>('browsing');
	const [index, setIndex] = useState(0);
	const [reported, setReported] = useState<Engagement[]>([]);

	function report(event: Engagement) {
		setReported((r) => (r.includes(event) ? r : [...r, event]));
	}
	/** Shows slide `n`, kept in range. Moving past the first slide counts as browsing. */
	function go(n: number) {
		const next = Math.min(slides.length - 1, Math.max(0, n));
		if (next !== 0) report('browsed');
		setIndex(next);
	}
	/** Shows a scene from the start. */
	function setScene(next: Scene) {
		setSceneState(next);
		setIndex(0);
		setReported([]);
	}

	return {
		scene,
		setScene,
		index,
		go,
		/** What a slide's link does here: in the app it asks the bridge to open the URL. */
		open: () => report('opened'),
		reported,
		styled: scene === 'styled',
		still: scene === 'reduced',
		narrow: scene === 'narrow'
	};
}
