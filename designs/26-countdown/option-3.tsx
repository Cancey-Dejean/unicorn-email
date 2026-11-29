'use client';

// 26 Countdown · Option 3: The deadline, with a bar
//
// The calm one. It says when the sale ends in the reader's own time ("Ends Sunday 30 November at
// 11:59 pm"), how much is left in whole units ("2 days left"), and a bar for how much of the sale
// has gone. Nothing ticks by the second: the text changes once a minute, and in the last hour it
// reads "4 minutes left" in the accent color. With reduced motion the bar jumps rather than
// slides. When it ends, it says when it ended. Designers style the bar and text with custom
// properties and ::part().
//
// Mobbin references (researched through the Mobbin MCP):
// - Navan — https://mobbin.com/screens/adcb5dcd-e39f-42f6-97ea-70e82da369fc
//   Taken: the time left in a quiet tinted panel, with a sentence on what happens when it runs out.
// - GetYourGuide — https://mobbin.com/screens/3e9f4aae-add7-4646-82e8-1f39eea9ec32
//   Taken: a small note with a clock icon and the time in plain words, not a big clock.
// - Uniswap — https://mobbin.com/screens/80c963a6-fe5e-4371-abd1-01721c08bc00
//   Taken: "ends in 5d 8h 7m" with no seconds, and a progress bar for how far along it is.
// - Klook — https://mobbin.com/screens/c7d634f7-7bd4-4067-a492-9db0de516196
//   Taken: the deadline next to the action it is about, in the same type as the heading.
import { ClockIcon } from 'lucide-react';
import { Controls } from '@/designs/22-template-gallery/parts/controls';
import { cn } from '@/lib/utils';
import { isFinal, saleLength, scenes, spoken, useCountdown } from './parts/clock';
import { Page, Promotion, Spec, sharedNotes } from './parts/promotion';

const deadlineFormat = new Intl.DateTimeFormat(undefined, {
	weekday: 'long',
	day: 'numeric',
	month: 'long',
	hour: 'numeric',
	minute: '2-digit'
});

export default function DeadlineWithABar() {
	const { scene, setScene, left, deadline, ended } = useCountdown();
	const styled = scene === 'styled';
	const still = scene === 'reduced';
	const final = isFinal(left);
	// The text and bar move once a minute, not every second.
	const minuteLeft = Math.ceil(left / 60_000) * 60_000;
	const gone = Math.min(100, Math.max(0, 100 - (minuteLeft / saleLength) * 100));

	return (
		<>
			<Controls value={scene} onChange={setScene} views={scenes} />
			<Page
				promotion={
					<Promotion styled={styled}>
						<div
							role="timer"
							aria-label={ended ? 'The sale has ended' : `Sale ends in ${spoken(left)}`}
							className={cn(
								'flex w-full max-w-sm flex-col gap-3 rounded-lg bg-stone-100 p-4 text-start',
								styled && 'rounded-none border border-emerald-950/30 bg-transparent'
							)}
						>
							<p
								aria-hidden
								data-part="deadline"
								className="flex items-center gap-2 text-sm font-medium"
							>
								<ClockIcon className="size-4 shrink-0" />
								{ended ? 'Ended ' : 'Ends '}
								{deadlineFormat.format(deadline)}
							</p>
							<div
								aria-hidden
								data-part="track"
								className={cn(
									'h-1.5 overflow-hidden rounded-full bg-stone-300',
									styled && 'rounded-none bg-emerald-950/15'
								)}
							>
								<div
									data-part="fill"
									style={{ width: `${ended ? 100 : gone}%` }}
									className={cn(
										'h-full rounded-full bg-stone-900',
										!still && 'transition-[width] duration-700',
										final && 'bg-orange-600',
										styled && 'rounded-none bg-emerald-950'
									)}
								/>
							</div>
							<p
								aria-hidden
								data-part="remaining"
								className={cn(
									'text-sm text-stone-600',
									final && 'font-medium text-orange-700',
									styled && 'text-emerald-900/80',
									styled && final && 'text-emerald-950'
								)}
							>
								{ended
									? 'This sale has ended. Thanks for looking.'
									: `${spoken(minuteLeft)} left. Sale prices apply to orders placed before then.`}
							</p>
						</div>
					</Promotion>
				}
				spec={
					<Spec
						summary="The deadline in the reader's own time, what is left in whole units, and a bar. Nothing changes faster than once a minute."
						props={[
							{
								name: 'endsAt',
								type: 'date and time',
								note: 'When the sale ends, with its time zone.'
							},
							{
								name: 'startsAt',
								type: 'date and time',
								note: 'When it began, for the bar. Leave empty for no bar.'
							},
							{ name: 'note', type: 'text, 120', note: 'After the time left.' },
							{ name: 'endedText', type: 'text, 120', note: 'Replaces the note once it ends.' }
						]}
						properties={[
							{ name: '--countdown-bg', note: 'the panel' },
							{ name: '--countdown-fg', note: 'text' },
							{ name: '--countdown-track', note: 'the bar behind' },
							{ name: '--countdown-fill', note: 'the bar' },
							{ name: '--countdown-accent', note: 'the last hour' }
						]}
						parts={[
							{ name: 'deadline', note: 'the date line' },
							{ name: 'track', note: 'the bar behind' },
							{ name: 'fill', note: 'the bar' },
							{ name: 'remaining', note: 'time left and the note' }
						]}
						css={`
							unicorn-countdown {
								--countdown-bg: transparent;
								--countdown-fill: #052e16;
								--countdown-track: rgb(5 46 22 / 0.15);
							}
							unicorn-countdown::part(deadline) {
								font-family: Georgia, serif;
							}
						`}
						notes={[
							{
								label: 'Reduced motion',
								text: 'The bar jumps to its new width instead of sliding.'
							},
							{
								label: 'Time zones',
								text: 'The deadline is shown in the reader’s time zone and language, worked out in the frame.'
							},
							...sharedNotes
						]}
					/>
				}
			/>
		</>
	);
}
