'use client';

// 30 Tabs · Option 2: Segmented control
//
// Two to four short names sharing one rounded track, the chosen one a raised tile that slides
// across. Every choice is always in view and easy to tap, but names have to stay short.
//
// Mobbin references (researched through the Mobbin MCP):
// - Cash App — https://mobbin.com/screens/71b5c8ff-9548-4d6f-ad60-1f046ff47414
//   Taken: a rounded grey track across the full width, the chosen half white, over a panel of
//   text and a list.
// - Jobber — https://mobbin.com/screens/2764ce79-bb9b-4ead-bb52-cd56dc495945
//   Taken: several short names sharing one track, the chosen one a raised white tile.
// - Apple Fitness — https://mobbin.com/screens/01e6de48-395e-4adf-b282-750de5fc5095
//   Taken: three equal segments with the content starting straight under them.
// - Atoms — https://mobbin.com/screens/7037a1be-5169-4544-93f1-cd0af9daaaf3
//   Taken: a warm neutral track on an off-white page, with no colour needed to show the choice.
import { Tabs } from '@base-ui/react/tabs';
import { Controls } from '@/designs/22-template-gallery/parts/controls';
import { cn } from '@/lib/utils';
import { Panels, items as all, scenes, useTabs } from './parts/items';
import { Page, Promotion, Spec, sharedNotes, sharedProps } from './parts/promotion';

/** Four at most, so every name fits its segment on a phone. */
const items = all.slice(0, 4);

export default function SegmentedControl() {
	const { scene, setScene, active, choose, reported, styled, still, narrow } = useTabs();

	return (
		<>
			<Controls value={scene} onChange={setScene} views={scenes} />
			<Page
				narrow={narrow}
				reported={reported}
				promotion={
					<Promotion styled={styled}>
						<Tabs.Root value={active} onValueChange={choose} className="flex flex-col gap-5 px-6">
							<Tabs.List
								activateOnFocus
								aria-label="About the Fjord table"
								data-part="list"
								className={cn(
									'relative grid auto-cols-fr grid-flow-col rounded-xl bg-stone-100 p-1',
									styled && 'rounded-none border border-emerald-950/30 bg-transparent'
								)}
							>
								<Tabs.Indicator
									data-part="indicator"
									className={cn(
										'absolute inset-y-1 left-(--active-tab-left) w-(--active-tab-width) rounded-lg bg-white shadow-sm ring-1 ring-black/5',
										styled && 'rounded-none bg-emerald-950 shadow-none ring-0',
										!still && 'transition-[left,width] duration-200 ease-out'
									)}
								/>
								{items.map((item, i) => (
									<Tabs.Tab
										key={item.title}
										value={i}
										data-part="tab"
										className={cn(
											'relative min-h-11 cursor-pointer rounded-lg px-1.5 py-1 text-sm leading-tight font-medium text-stone-600 -outline-offset-2 not-data-active:hover:text-stone-900 focus-visible:outline-2 focus-visible:outline-current data-active:text-stone-900',
											styled &&
												'rounded-none font-normal text-emerald-900 not-data-active:hover:text-emerald-950 data-active:text-[#f4efe6]',
											!still && 'transition-colors duration-150'
										)}
									>
										{item.title}
									</Tabs.Tab>
								))}
							</Tabs.List>
							<Panels
								items={items}
								active={active}
								still={still}
								className={cn('px-1 text-stone-700', styled && 'text-emerald-900/85')}
							/>
						</Tabs.Root>
					</Promotion>
				}
				spec={
					<Spec
						summary="Two to four short names sharing one rounded track, the chosen one a raised tile. Every choice is always in view."
						props={sharedProps(4, 16)}
						properties={[
							{ name: '--tabs-track', note: 'the track behind the names' },
							{ name: '--tabs-tile', note: 'the chosen tab’s tile' },
							{ name: '--tabs-color', note: 'the other tabs’ text' },
							{ name: '--tabs-active-color', note: 'the chosen tab’s text' },
							{ name: '--tabs-radius', note: 'corners of the track and tile' },
							{ name: '--tabs-font', note: 'all its text' }
						]}
						parts={[
							{ name: 'list', note: 'the track' },
							{ name: 'tab', note: 'one name, the button' },
							{ name: 'indicator', note: 'the raised tile' },
							{ name: 'panel', note: 'the text under the track' }
						]}
						css={`
							unicorn-slot {
								--tabs-track: transparent;
								--tabs-tile: #052e16;
								--tabs-active-color: #f4efe6;
								--tabs-radius: 0;
								--tabs-font: Georgia, serif;
							}
							unicorn-slot::part(list) {
								border: 1px solid #052e164d;
							}
						`}
						notes={[
							{
								label: 'Narrow panes',
								text: 'The same track at any width, split evenly, each segment 44 pixels tall. A name too long for its segment wraps onto a second line, which is why there are four at most.'
							},
							{
								label: 'Motion',
								text: 'The tile slides to the chosen name and the panel fades in. With reduced motion both change at once.'
							},
							...sharedNotes
						]}
					/>
				}
			/>
		</>
	);
}
