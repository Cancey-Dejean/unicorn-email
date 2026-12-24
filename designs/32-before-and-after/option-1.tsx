'use client';

// 32 Before and after · Option 1: Drag the divider
//
// The two pictures share one frame, split by a white line with a round handle. The reader drags the
// line, or taps anywhere on the picture to bring it there. It takes the least room and is the kind
// most readers know, but the line and handle always cover a little of the picture.
//
// Mobbin references (researched through the Mobbin MCP):
// - Photoroom — https://mobbin.com/screens/c81968f1-67c1-4652-bd13-bf8595e8605c
//   Taken: both versions of a photo in one frame, cut by a straight line that starts in the middle.
// - Hers — https://mobbin.com/screens/dc7b6682-eff4-4591-be82-a6d5d9fd6f62
//   Taken: a small white pill in the corner of each half, naming it.
// - Butter — https://mobbin.com/sites/sections/3e1db400-2e9f-477c-bdc7-f9209d245ca5
//   Taken: a thin white line down the full height of what it cuts, with its marker in white too.
import { ChevronsLeftRightIcon } from 'lucide-react';
import { Controls } from '@/designs/22-template-gallery/parts/controls';
import { cn } from '@/lib/utils';
import { Frame, Picture, Range, cut, scenes, sides, useCompare } from './parts/compare';
import { Page, Promotion, Spec, sharedNotes, sharedProps } from './parts/promotion';

const pill =
	'absolute bottom-3 rounded-full bg-white px-2.5 py-1 text-xs font-medium text-stone-900 shadow-sm';

export default function DragTheDivider() {
	const { scene, setScene, shown, show, reported, styled, narrow } = useCompare();

	return (
		<>
			<Controls value={scene} onChange={setScene} views={scenes} />
			<Page
				narrow={narrow}
				reported={reported}
				promotion={
					<Promotion styled={styled}>
						<Frame styled={styled}>
							<div
								className={cn(
									'relative aspect-4/3 overflow-hidden rounded-lg select-none',
									'outline-offset-2 has-focus-visible:outline-2 has-focus-visible:outline-(--compare-accent)',
									styled && 'rounded-none'
								)}
							>
								{(['before', 'after'] as const).map((side) => (
									<Picture key={side} side={side} style={cut(side, shown)}>
										<span
											aria-hidden
											data-part="label"
											className={cn(
												pill,
												side === 'before' ? 'left-3' : 'right-3',
												styled && 'rounded-none'
											)}
										>
											{sides[side].label}
										</span>
									</Picture>
								))}
								<span
									aria-hidden
									data-part="divider"
									className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white shadow-[0_0_4px_rgb(0_0_0/0.4)]"
									style={{ left: `${100 - shown}%` }}
								/>
								<span
									aria-hidden
									data-part="handle"
									className="pointer-events-none absolute top-1/2 grid size-11 -translate-1/2 place-items-center rounded-full bg-(--compare-accent) text-(--compare-on-accent) shadow-md ring-2 ring-white"
									style={{ left: `${100 - shown}%` }}
								>
									<ChevronsLeftRightIcon className="size-5" />
								</span>
								{/* Half a handle wider than the picture at each end, so the invisible thumb's centre is
								    always on the line. */}
								<Range
									shown={shown}
									show={show}
									className="absolute inset-y-0 -left-5.5 h-full w-[calc(100%+2.75rem)] cursor-ew-resize touch-pan-y appearance-none opacity-0 [&::-moz-range-thumb]:h-full [&::-moz-range-thumb]:w-11 [&::-webkit-slider-thumb]:h-100 [&::-webkit-slider-thumb]:w-11 [&::-webkit-slider-thumb]:appearance-none"
								/>
							</div>
						</Frame>
					</Promotion>
				}
				spec={
					<Spec
						summary="Two pictures in one frame, split by a line the reader drags."
						props={[
							...sharedProps,
							{
								name: 'start',
								type: 'number, 10 to 90',
								note: 'How much of the before picture shows at first, in percent. Optional, 50 if left out.'
							}
						]}
						properties={[
							{ name: '--compare-color', note: 'the title' },
							{ name: '--compare-accent', note: 'the handle' },
							{ name: '--compare-on-accent', note: 'the arrows on it' },
							{ name: '--compare-radius', note: 'corners' },
							{ name: '--compare-font', note: 'all its text' }
						]}
						parts={[
							{ name: 'heading', note: 'the title' },
							{ name: 'image', note: 'either picture' },
							{ name: 'label', note: 'the pill on each picture' },
							{ name: 'divider', note: 'the line' },
							{ name: 'handle', note: 'the round handle' }
						]}
						css={`
							unicorn-slot {
								--compare-color: #052e16;
								--compare-accent: #92400e;
								--compare-radius: 0;
								--compare-font: Georgia, serif;
							}
						`}
						notes={[
							{
								label: 'Screen readers and keyboard',
								text: 'Both pictures’ descriptions are read out, then a slider named by the title. The arrow keys move it by 5%, and Home and End show one whole picture.'
							},
							{
								label: 'Touch',
								text: 'A sideways drag moves the line, and an up or down swipe still scrolls the promotion.'
							},
							{
								label: 'Labels',
								text: 'Each is cut with its picture, so it goes when its picture is covered.'
							},
							{
								label: 'Motion',
								text: 'None of its own: the line only follows the reader. Reduced motion changes nothing.'
							},
							...sharedNotes
						]}
					/>
				}
			/>
		</>
	);
}
