'use client';

// 32 Before and after · Option 3: Two buttons
//
// One whole picture at a time, and a switch between Before and After under it. A tap fades one
// into the other, so the change shows in place, over the whole picture. No dragging at all, and
// the easiest to use with one hand or a switch device, but readers can't look at both at once.
//
// Mobbin references (researched through the Mobbin MCP):
// - Google Arts & Culture — https://mobbin.com/screens/379dc3f4-fcff-4a8a-a4cb-3e5a3356dfce
//   Taken: two joined buttons that change how one picture is shown, the chosen one filled.
// - Depop — https://mobbin.com/screens/6ddbe876-edc9-4d7b-ba12-90646da8aa7f
//   Taken: a grey switch as wide as the picture above it, the chosen part raised in white.
// - Yazio — https://mobbin.com/screens/7f05927d-90a9-4fc4-be2b-633648fb1664
//   Taken: plain Before and After as the only words the pictures need.
import { Controls } from '@/designs/22-template-gallery/parts/controls';
import { cn } from '@/lib/utils';
import { Frame, Picture, scenes, sides, title, useCompare } from './parts/compare';
import { Page, Promotion, Spec, sharedNotes, sharedProps } from './parts/promotion';

export default function TwoButtons() {
	const { scene, setScene, shown, show, reported, styled, still, narrow } = useCompare(0);
	const current = shown === 0 ? 'before' : 'after';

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
								<Picture side="before" hidden={current !== 'before'} />
								{/* Only the after picture fades, over the before one, so the wall never shows through. */}
								<Picture
									side="after"
									hidden={current !== 'after'}
									className={cn(
										current === 'after' ? 'opacity-100' : 'opacity-0',
										!still && 'transition-opacity duration-300'
									)}
								/>
							</div>
							<fieldset
								aria-label={title}
								data-part="switch"
								className={cn(
									'grid grid-cols-2 gap-1 rounded-lg bg-(--compare-soft) p-1',
									styled && 'rounded-none'
								)}
							>
								{(['before', 'after'] as const).map((side) => (
									<button
										key={side}
										type="button"
										data-part="button"
										aria-pressed={current === side}
										onClick={() => current !== side && show(side === 'after' ? 100 : 0)}
										className={cn(
											'min-h-11 cursor-pointer rounded-md text-sm font-medium text-(--compare-color)',
											'outline-offset-2 focus-visible:outline-2 focus-visible:outline-(--compare-accent)',
											'aria-pressed:bg-(--compare-accent) aria-pressed:text-(--compare-on-accent)',
											styled && 'rounded-none',
											!still && 'transition-colors duration-150'
										)}
									>
										{sides[side].label}
									</button>
								))}
							</fieldset>
						</Frame>
					</Promotion>
				}
				spec={
					<Spec
						summary="One whole picture at a time, and two buttons that fade between them."
						props={sharedProps}
						properties={[
							{ name: '--compare-color', note: 'the title and the other button' },
							{ name: '--compare-accent', note: 'the chosen button' },
							{ name: '--compare-on-accent', note: 'text on the chosen button' },
							{ name: '--compare-soft', note: 'behind the buttons' },
							{ name: '--compare-radius', note: 'corners' },
							{ name: '--compare-font', note: 'all its text' }
						]}
						parts={[
							{ name: 'heading', note: 'the title' },
							{ name: 'image', note: 'either picture' },
							{ name: 'switch', note: 'behind the buttons' },
							{ name: 'button', note: 'either button' }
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
								text: 'Two buttons in a group named by the title, the chosen one read as pressed. Only the picture in view is read out.'
							},
							{
								label: 'Touch',
								text: 'Tap only, so nothing gets in the way of scrolling.'
							},
							{
								label: 'Motion',
								text: 'One picture fades into the other. With reduced motion it changes at once.'
							},
							...sharedNotes
						]}
					/>
				}
			/>
		</>
	);
}
