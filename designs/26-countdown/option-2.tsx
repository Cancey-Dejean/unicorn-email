'use client';

// 26 Countdown · Option 2: A band across the top
//
// One line across the top of the promotion: "Ends in 2d 04h 13m". It counts in minutes until the
// last hour, then shows seconds and the band takes the accent color with "Hurry, ends in 4:58".
// A small dot pulses beside it unless the reader asks for reduced motion. When it ends, the band
// says so in the same place. It takes one line wherever the designer puts it, so it also works
// beside a product or under a button. Designers set the band's colors with custom properties and
// reach the text through ::part().
//
// Mobbin references (researched through the Mobbin MCP):
// - Codecademy — https://mobbin.com/screens/671e6416-420b-4da7-86cb-b5898151d3ff
//   Taken: the countdown as a band across the top, with the offer beside it.
// - Shop — https://mobbin.com/screens/6bf37a0e-818a-4cbd-926d-4597fd5b7b8b
//   Taken: a tinted strip with "your special offer ends in" and the time in bold.
// - Temu — https://mobbin.com/screens/5c04090f-fe1a-43d3-907b-eb28ab344e52
//   Taken: a short "Ends in" with the numbers inline, small enough to sit by a heading.
// - Etsy — https://mobbin.com/screens/d5036f13-895e-430a-b336-acb25427dd4c
//   Taken: "Sale ends in" as one line of colored text, not a block of its own.
import { Controls } from '@/designs/22-template-gallery/parts/controls';
import { cn } from '@/lib/utils';
import { isFinal, pad, scenes, split, spoken, useCountdown } from './parts/clock';
import { Page, Promotion, Spec, sharedNotes } from './parts/promotion';

function shortTime(ms: number) {
	const { days, hours, minutes, seconds } = split(ms);
	if (isFinal(ms)) return `${minutes}:${pad(seconds)}`;
	return days > 0 ? `${days}d ${pad(hours)}h ${pad(minutes)}m` : `${hours}h ${pad(minutes)}m`;
}

export default function BandAcrossTheTop() {
	const { scene, setScene, left, ended } = useCountdown();
	const styled = scene === 'styled';
	const still = scene === 'reduced';
	const final = isFinal(left);

	const band = (
		<div
			role="timer"
			aria-label={ended ? 'The sale has ended' : `Sale ends in ${spoken(left)}`}
			data-part="band"
			className={cn(
				'flex items-center justify-center gap-2 bg-stone-900 px-4 py-2.5 text-sm text-white',
				final && 'bg-orange-600',
				ended && 'bg-stone-100 text-stone-600',
				styled && 'bg-emerald-950 text-[#f4efe6]',
				styled && ended && 'bg-emerald-950/10 text-emerald-950'
			)}
		>
			{!ended && (
				<span aria-hidden className="relative flex size-2">
					{!still && (
						<span className="absolute inline-flex size-full animate-ping rounded-full bg-current opacity-60" />
					)}
					<span className="relative inline-flex size-2 rounded-full bg-current" />
				</span>
			)}
			<span aria-hidden data-part="label">
				{ended ? 'The Winter Sale has ended' : final ? 'Hurry, ends in' : 'Winter Sale ends in'}
			</span>
			{!ended && (
				<span aria-hidden data-part="time" className="font-semibold tabular-nums">
					{shortTime(left)}
				</span>
			)}
		</div>
	);

	return (
		<>
			<Controls value={scene} onChange={setScene} views={scenes} />
			<Page
				promotion={
					<Promotion styled={styled} top={band}>
						{/* The same component again, placed inline by the designer. */}
						<p
							className={cn(
								'rounded-full border px-3 py-1 text-xs text-stone-600',
								styled && 'border-emerald-950/30 text-emerald-900'
							)}
						>
							{ended ? (
								'Sale prices have ended'
							) : (
								<>
									Order before{' '}
									<span
										className={cn('font-semibold text-orange-700', styled && 'text-emerald-950')}
									>
										{shortTime(left)}
									</span>{' '}
									runs out
								</>
							)}
						</p>
					</Promotion>
				}
				spec={
					<Spec
						summary="One line, in minutes until the last hour and then in seconds. The designer places it as a band or inline."
						props={[
							{
								name: 'endsAt',
								type: 'date and time',
								note: 'When the sale ends, with its time zone.'
							},
							{ name: 'label', type: 'text, 40', note: 'Before the time. "Winter Sale ends in".' },
							{
								name: 'finalLabel',
								type: 'text, 40',
								note: 'In the last hour. "Hurry, ends in".'
							},
							{ name: 'endedText', type: 'text, 120', note: 'Replaces the line once it ends.' }
						]}
						properties={[
							{ name: '--countdown-bg', note: 'band background' },
							{ name: '--countdown-fg', note: 'band text' },
							{ name: '--countdown-accent', note: 'the band in the last hour' },
							{ name: '--countdown-font', note: 'the line' }
						]}
						parts={[
							{ name: 'band', note: 'the whole line' },
							{ name: 'label', note: 'the words' },
							{ name: 'time', note: 'the numbers' }
						]}
						css={`
							unicorn-countdown {
								--countdown-bg: #052e16;
								--countdown-fg: #f4efe6;
								--countdown-accent: #052e16;
							}
							unicorn-countdown::part(time) {
								font-family: Georgia, serif;
								letter-spacing: 0.05em;
							}
						`}
						notes={[
							{
								label: 'Reduced motion',
								text: 'The dot stays still; the numbers change as usual.'
							},
							...sharedNotes
						]}
					/>
				}
			/>
		</>
	);
}
