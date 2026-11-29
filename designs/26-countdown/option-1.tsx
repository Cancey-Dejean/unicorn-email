'use client';

// 26 Countdown · Option 1: Tiles for each unit
//
// The classic sale clock: days, hours, minutes and seconds each in a tile with its label under
// it, centred in the promotion. Days drop off when there are none left, and in the last hour the
// tiles take the accent color. Each change slides the new number in, unless the reader asks for
// reduced motion. When it ends, the tiles give way to the designer's ended text. Designers style
// it with custom properties for the tile colors, radius and font, and ::part() for anything else.
//
// Mobbin references (researched through the Mobbin MCP):
// - Flodesk — https://mobbin.com/screens/02f3dc8a-42d8-4291-a0f1-450d9b5bf4ad
//   Taken: four units in a row with small uppercase labels under the numbers, inside an email.
// - Best Buy — https://mobbin.com/screens/c6c6542c-e6cc-4bdb-aa16-26c5a9f3aab6
//   Taken: each number in its own dark tile, with the unit under it.
// - Swiggy — https://mobbin.com/screens/b50167a6-96ba-4ea8-8a3e-bb9b5d6267a5
//   Taken: tiles joined into one block that sits on top of the promotion's artwork.
// - Uxcel — https://mobbin.com/screens/165ede79-21ff-4a81-adda-68a942c39c21
//   Taken: days shown only while there are some, and the timer between the offer and its button.
import { Controls } from '@/designs/22-template-gallery/parts/controls';
import { cn } from '@/lib/utils';
import { isFinal, pad, scenes, split, spoken, useCountdown } from './parts/clock';
import { Page, Promotion, Spec, sharedNotes } from './parts/promotion';

export default function TilesForEachUnit() {
	const { scene, setScene, left, ended } = useCountdown();
	const styled = scene === 'styled';
	const still = scene === 'reduced';
	const final = isFinal(left);
	const { days, hours, minutes, seconds } = split(left);
	const units = [
		...(days > 0 ? [{ value: days, label: days === 1 ? 'Day' : 'Days' }] : []),
		{ value: hours, label: 'Hours' },
		{ value: minutes, label: 'Minutes' },
		{ value: seconds, label: 'Seconds' }
	];

	return (
		<>
			<Controls value={scene} onChange={setScene} views={scenes} />
			<Page
				promotion={
					<Promotion styled={styled}>
						<div
							role="timer"
							aria-label={ended ? 'The sale has ended' : `Sale ends in ${spoken(left)}`}
							className="flex flex-col items-center gap-2"
						>
							<p
								className={cn(
									'text-xs font-medium tracking-widest text-stone-500 uppercase',
									styled && 'text-emerald-900/70'
								)}
							>
								{ended ? 'The Winter Sale' : 'Sale ends in'}
							</p>
							{ended ? (
								<p
									data-part="ended"
									className={cn(
										'rounded-lg bg-stone-100 px-5 py-3 text-sm font-medium',
										styled && 'rounded-none bg-emerald-950 text-[#f4efe6]'
									)}
								>
									This sale has ended. Thanks for looking.
								</p>
							) : (
								<div aria-hidden className="flex gap-2">
									{units.map((unit) => (
										<div
											key={unit.label}
											data-part="unit"
											className="flex w-16 flex-col items-center gap-1.5"
										>
											<span
												data-part="value"
												className={cn(
													'flex h-16 w-full items-center justify-center overflow-hidden rounded-lg bg-stone-900 text-2xl font-semibold text-white tabular-nums',
													final && 'bg-orange-600',
													styled &&
														'rounded-none border border-emerald-950 bg-transparent font-normal text-emerald-950',
													styled && final && 'bg-emerald-950 text-[#f4efe6]'
												)}
											>
												<span
													key={unit.value}
													className={cn(!still && 'animate-in duration-200 slide-in-from-top-full')}
												>
													{pad(unit.value)}
												</span>
											</span>
											<span
												data-part="label"
												className={cn(
													'text-[0.65rem] font-medium tracking-widest text-stone-500 uppercase',
													styled && 'text-emerald-900/70'
												)}
											>
												{unit.label}
											</span>
										</div>
									))}
								</div>
							)}
						</div>
					</Promotion>
				}
				spec={
					<Spec
						summary="Tiles for each unit, days dropped when there are none, the accent color for the last hour."
						props={[
							{
								name: 'endsAt',
								type: 'date and time',
								note: 'When the sale ends, with its time zone.'
							},
							{ name: 'label', type: 'text, 40', note: 'Above the tiles. "Sale ends in".' },
							{
								name: 'endedText',
								type: 'text, 120',
								note: 'Shown instead of the tiles once it ends.'
							},
							{
								name: 'units',
								type: 'enum',
								note: 'Days to seconds, or days to minutes for a calmer clock.'
							}
						]}
						properties={[
							{ name: '--countdown-tile-bg', note: 'tile background' },
							{ name: '--countdown-tile-fg', note: 'numbers' },
							{ name: '--countdown-accent', note: 'tiles in the last hour' },
							{ name: '--countdown-radius', note: 'tile corners' },
							{ name: '--countdown-font', note: 'numbers and labels' }
						]}
						parts={[
							{ name: 'unit', note: 'one tile and its label' },
							{ name: 'value', note: 'the tile' },
							{ name: 'label', note: 'Days, Hours…' },
							{ name: 'ended', note: 'the ended text' }
						]}
						css={`
							unicorn-countdown {
								--countdown-tile-bg: transparent;
								--countdown-tile-fg: #052e16;
								--countdown-accent: #052e16;
								--countdown-radius: 0;
								--countdown-font: Georgia, serif;
							}
							unicorn-countdown::part(value) {
								border: 1px solid #052e16;
							}
						`}
						notes={[
							{
								label: 'Reduced motion',
								text: 'Numbers change in place, with no slide.'
							},
							...sharedNotes
						]}
					/>
				}
			/>
		</>
	);
}
