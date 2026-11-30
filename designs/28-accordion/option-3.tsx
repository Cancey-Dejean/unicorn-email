'use client';

// 28 Accordion · Option 3: Product details
//
// The shop's product-page pattern: short headings in small capitals between firm rules, each with
// a plus that becomes a minus when it is open. One answer is open at a time, so the promotion
// keeps its length. Suits headings ("Delivery", "Returns") as much as questions, and looks the
// most like a shop the reader already knows.
//
// Mobbin references (researched through the Mobbin MCP):
// - H&M — https://mobbin.com/screens/ad8f75af-fe81-4910-8cd9-594012290f75
//   Taken: short headings in capitals with a plus at the end, between thin rules.
// - On — https://mobbin.com/screens/27cc38cc-9f07-4288-80fc-67c304bfe9d5
//   Taken: darker rules above and below the whole list, setting it apart from the page.
// - UNIQLO — https://mobbin.com/screens/e6229478-45e6-48cb-8c75-3917b2a11af5
//   Taken: delivery and returns as sections of their own, closed until the reader asks.
// - Vestiaire Collective — https://mobbin.com/screens/92d3ecc0-c19a-4360-969e-0cd8e3adb692
//   Taken: one section open with its text under the heading, the others closed below it.
import { Minus, Plus } from 'lucide-react';
import { Controls } from '@/designs/22-template-gallery/parts/controls';
import { cn } from '@/lib/utils';
import { items, scenes, useAccordion } from './parts/items';
import { Page, Promotion, Spec, sharedNotes, sharedProps } from './parts/promotion';

/** Short headings for the same answers, as a shop would write them. */
const headings = ['Making time', 'Delivery', 'Returns', 'Care'];

export default function ProductDetails() {
	const { scene, setScene, open, toggle, reported, styled, narrow } = useAccordion({
		single: true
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
							<div
								className={cn(
									'border-y border-stone-900',
									styled && 'border-emerald-950 font-serif'
								)}
							>
								{items.map((item, i) => (
									<details
										key={item.title}
										data-part="item"
										open={open.includes(i)}
										onToggle={(e) => toggle(i, e.currentTarget.open)}
										className={cn(
											'group border-b border-stone-200 last:border-b-0',
											styled && 'border-emerald-950/25'
										)}
									>
										<summary
											data-part="summary"
											className="flex cursor-pointer list-none items-center justify-between gap-4 py-3.5 text-start text-xs font-medium tracking-[0.08em] uppercase [&::-webkit-details-marker]:hidden"
										>
											{headings[i]}
											<span aria-hidden data-part="marker" className="shrink-0">
												<Plus className="size-4 group-open:hidden" />
												<Minus className="hidden size-4 group-open:block" />
											</span>
										</summary>
										<div
											data-part="body"
											className={cn(
												'flex flex-col gap-2 pb-4 text-sm leading-relaxed text-stone-700',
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
						summary="Short headings in small capitals between firm rules, a plus that becomes a minus. One answer open at a time."
						props={[
							...sharedProps,
							{
								name: 'allowMultiple',
								type: 'boolean, optional',
								note: 'Off by default: opening one answer closes the others. On lets several stay open.'
							}
						]}
						properties={[
							{ name: '--accordion-rule', note: 'the rules above and below the list' },
							{ name: '--accordion-divider', note: 'the lines between sections' },
							{ name: '--accordion-title-fg', note: 'headings and markers' },
							{ name: '--accordion-body-fg', note: 'answers' },
							{ name: '--accordion-font', note: 'all its text' }
						]}
						parts={[
							{ name: 'heading', note: 'the label, when it is set' },
							{ name: 'item', note: 'one section, heading and answer' },
							{ name: 'summary', note: 'the heading, the button' },
							{ name: 'marker', note: 'the plus or minus' },
							{ name: 'body', note: 'the answer' }
						]}
						css={`
							unicorn-slot {
								--accordion-rule: #052e16;
								--accordion-divider: #052e1640;
								--accordion-title-fg: #052e16;
								--accordion-font: Georgia, serif;
							}
							unicorn-slot::part(summary) {
								letter-spacing: 0.04em;
							}
						`}
						notes={[
							{
								label: 'One at a time',
								text: 'Opening a section closes the one that was open, so the promotion stays about the same length as the reader moves through it.'
							},
							{
								label: 'Motion',
								text: 'None to reduce: the plus swaps for a minus and the answer appears in place.'
							},
							...sharedNotes
						]}
					/>
				}
			/>
		</>
	);
}
