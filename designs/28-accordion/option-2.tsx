'use client';

// 28 Accordion · Option 2: Separate cards
//
// Each question in its own rounded card with a little space between, on the promotion's ground.
// The open card takes a soft tint, so the reader sees at a glance which answer they are in. A
// small chevron sits at the end of each question. Several can be open at once. The friendliest
// of the three, and the easiest to tap on a phone.
//
// Mobbin references (researched through the Mobbin MCP):
// - Alan — https://mobbin.com/screens/f35c6e5e-a199-45d1-a92d-2cd05ca89401
//   Taken: separate rounded cards for each question, the open one tinted with its answer inside.
// - Deel — https://mobbin.com/screens/f0de1a05-e4e8-4ff5-a044-ef66f071a9e5
//   Taken: cards with a light border and generous padding, the chevron at the end of the question.
// - Zip — https://mobbin.com/screens/0e8de6d6-0250-4da3-9b76-62aa138b4caf
//   Taken: a tinted ground for the open answer, with the answer's text in the card under its question.
// - Flo — https://mobbin.com/screens/d85ff12c-19f5-4638-b197-f0df8e53c506
//   Taken: a short heading over the cards naming what the questions are about.
import { ChevronDown } from 'lucide-react';
import { Controls } from '@/designs/22-template-gallery/parts/controls';
import { cn } from '@/lib/utils';
import { items, scenes, useAccordion } from './parts/items';
import { Page, Promotion, Spec, sharedNotes, sharedProps } from './parts/promotion';

export default function SeparateCards() {
	const { scene, setScene, open, toggle, reported, styled, still, narrow } = useAccordion({
		single: false
	});

	return (
		<>
			<Controls value={scene} onChange={setScene} views={scenes} />
			<Page
				narrow={narrow}
				reported={reported}
				promotion={
					<Promotion styled={styled}>
						<section
							aria-label="Before you order"
							className={cn('flex flex-col gap-2 px-6', styled && 'font-serif')}
						>
							<h2 data-part="heading" className="pb-1 text-sm font-medium">
								Before you order
							</h2>
							{items.map((item, i) => (
								<details
									key={item.title}
									data-part="item"
									open={open.includes(i)}
									onToggle={(e) => toggle(i, e.currentTarget.open)}
									className={cn(
										'group rounded-xl border border-stone-200 bg-white open:border-amber-200 open:bg-amber-50/70',
										styled &&
											'rounded-none border-emerald-950/30 bg-transparent open:border-emerald-950/60 open:bg-emerald-950/5'
									)}
								>
									<summary
										data-part="summary"
										className="flex cursor-pointer list-none items-center justify-between gap-4 px-4 py-3.5 text-start text-sm font-medium [&::-webkit-details-marker]:hidden"
									>
										{item.title}
										<ChevronDown
											aria-hidden
											data-part="marker"
											className={cn(
												'size-4 shrink-0 text-stone-500 group-open:rotate-180',
												styled && 'text-emerald-950',
												!still && 'transition-transform duration-200'
											)}
										/>
									</summary>
									<div
										data-part="body"
										className={cn(
											'flex flex-col gap-2 px-4 pb-4 text-sm leading-relaxed text-stone-700',
											styled && 'text-emerald-900/85'
										)}
									>
										{item.body}
									</div>
								</details>
							))}
						</section>
					</Promotion>
				}
				spec={
					<Spec
						summary="Each question in its own rounded card; the open one takes a soft tint. Several answers can be open at once."
						props={[
							...sharedProps,
							{
								name: 'allowMultiple',
								type: 'boolean, optional',
								note: 'Whether several answers can be open at once (the default) or opening one closes the others.'
							}
						]}
						properties={[
							{ name: '--accordion-card-bg', note: 'a closed card' },
							{ name: '--accordion-open-bg', note: 'the open card’s tint' },
							{ name: '--accordion-border', note: 'card borders' },
							{ name: '--accordion-radius', note: 'card corners' },
							{ name: '--accordion-gap', note: 'space between cards' },
							{ name: '--accordion-font', note: 'all its text' }
						]}
						parts={[
							{ name: 'heading', note: 'the label above the cards' },
							{ name: 'item', note: 'one card, question and answer' },
							{ name: 'summary', note: 'the question, the button' },
							{ name: 'marker', note: 'the chevron' },
							{ name: 'body', note: 'the answer' }
						]}
						css={`
							unicorn-slot {
								--accordion-card-bg: transparent;
								--accordion-open-bg: #052e160d;
								--accordion-border: #052e164d;
								--accordion-radius: 0;
								--accordion-font: Georgia, serif;
							}
						`}
						notes={[
							{
								label: 'Touch',
								text: 'The whole question is the target, at least 44 pixels tall, with space between cards so a thumb doesn’t open the wrong one.'
							},
							{
								label: 'Motion',
								text: 'The chevron turns and the tint fades in as an answer opens. With reduced motion both change at once; the answer always appears in place.'
							},
							...sharedNotes
						]}
					/>
				}
			/>
		</>
	);
}
