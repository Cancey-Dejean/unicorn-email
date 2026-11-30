'use client';

// 28 Accordion · Option 1: Divided rows
//
// The questions as full-width rows divided by hairlines, each a bold question with a chevron at
// its end. Opening one turns the chevron and shows the answer under the question, in the row's
// own width. Several can be open at once. The quietest of the three: it reads as part of the
// promotion's text rather than a widget dropped into it.
//
// Mobbin references (researched through the Mobbin MCP):
// - Tripadvisor — https://mobbin.com/screens/35ea2f51-0bb3-4f1c-b970-e822f849a644
//   Taken: bold questions in full-width rows with hairlines, the answer in plain text under its row.
// - Beli — https://mobbin.com/screens/4075adf2-b705-466b-9944-4011513ba009
//   Taken: a chevron at the end of each question that turns to point up when it is open.
// - IKEA — https://mobbin.com/screens/e52d2f35-255b-4bd5-ac13-64aa0c45a2bb
//   Taken: long questions wrapping onto two lines, with the chevron staying at the end.
// - Chime — https://mobbin.com/screens/429caf0e-1a6b-4069-8b16-db0073f4cdfa
//   Taken: several answers open at once, each under its own question.
import { ChevronDown } from 'lucide-react';
import { Controls } from '@/designs/22-template-gallery/parts/controls';
import { cn } from '@/lib/utils';
import { items, scenes, useAccordion } from './parts/items';
import { Page, Promotion, Spec, sharedNotes, sharedProps } from './parts/promotion';

export default function DividedRows() {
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
						<section aria-label="Before you order" className="px-6">
							<h2 data-part="heading" className="pb-2 text-sm font-medium">
								Before you order
							</h2>
							<div
								className={cn(
									'border-t border-stone-200',
									styled && 'border-emerald-950/30 font-serif'
								)}
							>
								{items.map((item, i) => (
									<details
										key={item.title}
										data-part="item"
										open={open.includes(i)}
										onToggle={(e) => toggle(i, e.currentTarget.open)}
										className={cn(
											'group border-b border-stone-200',
											styled && 'border-emerald-950/30'
										)}
									>
										<summary
											data-part="summary"
											className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-start text-[15px] font-semibold [&::-webkit-details-marker]:hidden"
										>
											{item.title}
											<ChevronDown
												aria-hidden
												data-part="marker"
												className={cn(
													'size-4 shrink-0 group-open:rotate-180',
													!still && 'transition-transform duration-200'
												)}
											/>
										</summary>
										<div
											data-part="body"
											className={cn(
												'flex flex-col gap-2 pb-4 text-sm leading-relaxed text-stone-600',
												styled && 'text-emerald-900/85'
											)}
										>
											{item.body}
										</div>
									</details>
								))}
							</div>
						</section>
					</Promotion>
				}
				spec={
					<Spec
						summary="Full-width rows divided by hairlines, a chevron at the end of each question. Several answers can be open at once."
						props={[
							...sharedProps,
							{
								name: 'allowMultiple',
								type: 'boolean, optional',
								note: 'Whether several answers can be open at once (the default) or opening one closes the others.'
							}
						]}
						properties={[
							{ name: '--accordion-divider', note: 'the hairlines' },
							{ name: '--accordion-title-fg', note: 'questions and chevrons' },
							{ name: '--accordion-body-fg', note: 'answers' },
							{ name: '--accordion-font', note: 'all its text' }
						]}
						parts={[
							{ name: 'heading', note: 'the label above the questions' },
							{ name: 'item', note: 'one row, question and answer' },
							{ name: 'summary', note: 'the question, the button' },
							{ name: 'marker', note: 'the chevron' },
							{ name: 'body', note: 'the answer' }
						]}
						css={`
							unicorn-slot {
								--accordion-divider: #052e164d;
								--accordion-title-fg: #052e16;
								--accordion-body-fg: #14532d;
								--accordion-font: Georgia, serif;
							}
							unicorn-slot::part(summary) {
								font-weight: 400;
							}
						`}
						notes={[
							{
								label: 'Motion',
								text: 'The chevron turns as an answer opens. With reduced motion it flips without turning; the answer always appears in place, with nothing sliding.'
							},
							...sharedNotes
						]}
					/>
				}
			/>
		</>
	);
}
