'use client';

// 32 Before and after · Option 2: Slider under the picture
//
// The same split picture with only a thin line on it, and the control below: a wide track between
// "Before" and "After", with room for a sentence on each side. A finger never covers the picture
// or gets in the way of scrolling, and there is a place for words, but it is the tallest option.
//
// Mobbin references (researched through the Mobbin MCP):
// - Photoroom — https://mobbin.com/screens/581c0f2a-743c-4464-bb1a-c5ac3c2c2625
//   Taken: a thick rounded track with a large white knob under the picture, between the words
//   Before and After.
// - Canva — https://mobbin.com/screens/7c27899a-7b1e-4178-92c6-7c985ed42764
//   Taken: the picture left clear, with the slider in its own area below it.
// - Yazio — https://mobbin.com/screens/7f05927d-90a9-4fc4-be2b-633648fb1664
//   Taken: a caption under each half of the picture, in small grey type.
import { Controls } from '@/designs/22-template-gallery/parts/controls';
import { cn } from '@/lib/utils';
import { Frame, Picture, Range, cut, scenes, sides, useCompare } from './parts/compare';
import { Page, Promotion, Spec, sharedNotes, sharedProps } from './parts/promotion';

export default function SliderUnderThePicture() {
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
									'relative aspect-4/3 overflow-hidden rounded-lg',
									styled && 'rounded-none'
								)}
							>
								{(['before', 'after'] as const).map((side) => (
									<Picture key={side} side={side} style={cut(side, shown)} />
								))}
								<span
									aria-hidden
									data-part="divider"
									className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white shadow-[0_0_4px_rgb(0_0_0/0.4)]"
									style={{ left: `${100 - shown}%` }}
								/>
							</div>
							<div className="grid grid-cols-2 gap-x-6 gap-y-1">
								<Range
									shown={shown}
									show={show}
									className={cn(
										'col-span-2 h-11 w-full cursor-pointer touch-pan-y appearance-none rounded-full bg-(--compare-soft) bg-clip-content py-1.5',
										'outline-offset-0 focus-visible:outline-2 focus-visible:outline-(--compare-accent)',
										'[&::-webkit-slider-thumb]:size-8 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-4 [&::-webkit-slider-thumb]:border-(--compare-soft) [&::-webkit-slider-thumb]:bg-(--compare-accent)',
										'[&::-moz-range-thumb]:box-border [&::-moz-range-thumb]:size-8 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-4 [&::-moz-range-thumb]:border-(--compare-soft) [&::-moz-range-thumb]:bg-(--compare-accent)',
										styled &&
											'rounded-none [&::-moz-range-thumb]:rounded-none [&::-webkit-slider-thumb]:rounded-none'
									)}
								/>
								{(['before', 'after'] as const).map((side) => (
									<div
										key={side}
										data-part="caption"
										className={cn('flex flex-col gap-0.5', side === 'after' && 'text-end')}
									>
										<p className="text-sm font-medium">{sides[side].label}</p>
										<p className="text-sm leading-snug text-pretty text-(--compare-muted)">
											{sides[side].text}
										</p>
									</div>
								))}
							</div>
						</Frame>
					</Promotion>
				}
				spec={
					<Spec
						summary="Two pictures in one frame, with the slider and a sentence for each side below."
						props={[
							...sharedProps,
							{
								name: 'before.text, after.text',
								type: 'text, 120',
								note: 'A sentence under each end of the slider. Optional.'
							},
							{
								name: 'start',
								type: 'number, 10 to 90',
								note: 'How much of the before picture shows at first, in percent. Optional, 50 if left out.'
							}
						]}
						properties={[
							{ name: '--compare-color', note: 'the title and labels' },
							{ name: '--compare-muted', note: 'the sentences' },
							{ name: '--compare-accent', note: 'the knob' },
							{ name: '--compare-soft', note: 'the track' },
							{ name: '--compare-radius', note: 'corners' },
							{ name: '--compare-font', note: 'all its text' }
						]}
						parts={[
							{ name: 'heading', note: 'the title' },
							{ name: 'image', note: 'either picture' },
							{ name: 'divider', note: 'the line on the picture' },
							{ name: 'slider', note: 'the track' },
							{ name: 'caption', note: 'the words for each side' }
						]}
						css={`
							unicorn-slot {
								--compare-color: #052e16;
								--compare-accent: #92400e;
								--compare-soft: #e0d5bd;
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
								text: 'Only the track takes the drag, so the picture never gets in the way of scrolling.'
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
