'use client';

// 30 Tabs · Option 1: Underlined row
//
// The tabs as plain words in one row over a hairline, a firm line under the chosen one that
// slides to the next. With more tabs than fit, the row scrolls sideways and fades at the edge.
// The quietest, and the one that holds the most tabs.
//
// Mobbin references (researched through the Mobbin MCP):
// - ZARA — https://mobbin.com/screens/4e9f7965-a073-45f7-9bab-8915c6909410
//   Taken: plain text tabs in one row above the details of a product, the chosen one in heavier
//   type.
// - Erewhon — https://mobbin.com/screens/3a8cb035-47fa-462d-8487-fe38ce3dc002
//   Taken: a thin line under the chosen tab only, the other tab in grey.
// - Ro — https://mobbin.com/screens/9e78b9a2-dbee-4a5e-a961-b58e268776d6
//   Taken: a hairline under the whole row, with a thicker bar on it under the chosen tab.
// - Tripadvisor — https://mobbin.com/screens/2ccad18a-fda6-4012-b821-e44e697ca6e7
//   Taken: a row too long for the phone that scrolls sideways, cut off at the edge so the reader
//   sees there is more.
import { Tabs } from '@base-ui/react/tabs';
import { useState } from 'react';
import { Controls } from '@/designs/22-template-gallery/parts/controls';
import { cn } from '@/lib/utils';
import { Panels, items, scenes, useTabs } from './parts/items';
import { Page, Promotion, Spec, sharedNotes, sharedProps } from './parts/promotion';

/** Which edges of the row have more tabs past them. */
function edges(row: HTMLElement) {
	return {
		start: row.scrollLeft > 1,
		end: row.scrollLeft + row.clientWidth < row.scrollWidth - 1
	};
}

export default function UnderlinedRow() {
	const { scene, setScene, active, choose, reported, styled, still, narrow } = useTabs();
	const [more, setMore] = useState({ start: false, end: false });

	return (
		<>
			<Controls value={scene} onChange={setScene} views={scenes} />
			<Page
				narrow={narrow}
				reported={reported}
				promotion={
					<Promotion styled={styled}>
						<Tabs.Root value={active} onValueChange={choose} className="flex flex-col gap-4 px-6">
							<div
								className={cn('border-b border-stone-200', styled && 'border-emerald-950/25')}
								style={{
									maskImage: `linear-gradient(to right, ${more.start ? 'transparent' : '#000'}, #000 2.5rem, #000 calc(100% - 2.5rem), ${more.end ? 'transparent' : '#000'})`
								}}
							>
								<Tabs.List
									activateOnFocus
									aria-label="About the Fjord table"
									data-part="list"
									ref={(row) => {
										if (!row) return;
										const update = () =>
											setMore((was) => {
												const now = edges(row);
												return was.start === now.start && was.end === now.end ? was : now;
											});
										const observer = new ResizeObserver(update);
										observer.observe(row);
										row.addEventListener('scroll', update, { passive: true });
										return () => {
											observer.disconnect();
											row.removeEventListener('scroll', update);
										};
									}}
									className="relative flex [scrollbar-width:none] gap-6 overflow-x-auto"
								>
									{items.map((item, i) => (
										<Tabs.Tab
											key={item.title}
											value={i}
											data-part="tab"
											className={cn(
												'min-h-11 shrink-0 cursor-pointer rounded-sm text-sm whitespace-nowrap text-stone-500 -outline-offset-2 not-data-active:hover:text-stone-900 focus-visible:outline-2 focus-visible:outline-current data-active:font-medium data-active:text-stone-900',
												styled &&
													'text-emerald-900/70 not-data-active:hover:text-emerald-950 data-active:text-emerald-950',
												!still && 'transition-colors duration-150'
											)}
										>
											{item.title}
										</Tabs.Tab>
									))}
									<Tabs.Indicator
										data-part="indicator"
										className={cn(
											'absolute bottom-0 left-(--active-tab-left) h-0.5 w-(--active-tab-width) bg-stone-900',
											styled && 'bg-amber-700',
											!still && 'transition-[left,width] duration-200 ease-out'
										)}
									/>
								</Tabs.List>
							</div>
							<Panels
								items={items}
								active={active}
								still={still}
								className={cn('text-stone-700', styled && 'text-emerald-900/85')}
							/>
						</Tabs.Root>
					</Promotion>
				}
				spec={
					<Spec
						summary="Plain words in one row, a firm line under the chosen one. The row scrolls sideways when the tabs don’t fit."
						props={sharedProps(8, 30)}
						properties={[
							{ name: '--tabs-color', note: 'the other tabs’ text' },
							{ name: '--tabs-active-color', note: 'the chosen tab’s text' },
							{ name: '--tabs-line', note: 'the hairline under the row' },
							{ name: '--tabs-indicator', note: 'the line under the chosen tab' },
							{ name: '--tabs-gap', note: 'space between tabs' },
							{ name: '--tabs-font', note: 'all its text' }
						]}
						parts={[
							{ name: 'list', note: 'the row of tabs' },
							{ name: 'tab', note: 'one tab, the button' },
							{ name: 'indicator', note: 'the line under the chosen tab' },
							{ name: 'panel', note: 'the text under the row' }
						]}
						css={`
							unicorn-slot {
								--tabs-active-color: #052e16;
								--tabs-line: #052e1640;
								--tabs-indicator: #b45309;
								--tabs-font: Georgia, serif;
							}
						`}
						notes={[
							{
								label: 'Narrow panes',
								text: 'The row scrolls sideways and fades at whichever edge has more. Moving to a tab with the keyboard brings it into view. Each tab is 44 pixels tall.'
							},
							{
								label: 'Motion',
								text: 'The line slides to the chosen tab and the panel fades in. With reduced motion both change at once.'
							},
							...sharedNotes
						]}
					/>
				}
			/>
		</>
	);
}
