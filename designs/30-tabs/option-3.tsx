'use client';

// 30 Tabs · Option 3: List beside the panel
//
// The names in a list down the side, the chosen one marked, with its panel alongside. Room for
// longer names and up to eight of them. On a narrow pane the list becomes a row of pills above
// the panel.
//
// Mobbin references (researched through the Mobbin MCP):
// - Intercom — https://mobbin.com/sites/sections/fe15fe44-d336-4234-9780-e70800155eb1
//   Taken: names in a list divided by hairlines, the chosen one dark with a mark at its start,
//   its content alongside.
// - Ada — https://mobbin.com/sites/sections/9b10b8f3-262e-497f-9d9a-6dabc7e14593
//   Taken: a short vertical list where the chosen name is filled in and changes what is beside
//   it.
// - Sonos — https://mobbin.com/screens/c67331c3-0a11-4971-b098-f1144046f003
//   Taken: on a phone, a row of pills that scrolls sideways, the chosen one solid black.
import { Tabs } from '@base-ui/react/tabs';
import { Controls } from '@/designs/22-template-gallery/parts/controls';
import { useIsMobile } from '@/hooks/use-mobile';
import { cn } from '@/lib/utils';
import { Panels, items, scenes, useTabs } from './parts/items';
import { Page, Promotion, Spec, sharedNotes, sharedProps } from './parts/promotion';

export default function ListBesideThePanel() {
	const { scene, setScene, active, choose, reported, styled, still, narrow } = useTabs();
	// In the component this follows the slot's own width, not the window's.
	const pills = useIsMobile() || narrow;

	return (
		<>
			<Controls value={scene} onChange={setScene} views={scenes} />
			<Page
				narrow={narrow}
				reported={reported}
				promotion={
					<Promotion styled={styled}>
						<Tabs.Root
							value={active}
							onValueChange={choose}
							orientation={pills ? 'horizontal' : 'vertical'}
							className={cn(
								'mx-6',
								pills
									? 'flex flex-col gap-4'
									: 'grid grid-cols-[11rem_minmax(0,1fr)] gap-7 border-y border-stone-200',
								!pills && styled && 'border-emerald-950/25'
							)}
						>
							<Tabs.List
								activateOnFocus
								aria-label="About the Fjord table"
								data-part="list"
								className={cn(
									pills
										? '-mx-6 flex gap-2 overflow-x-auto px-6 [scrollbar-width:none]'
										: 'flex flex-col divide-y divide-stone-200',
									!pills && styled && 'divide-emerald-950/25'
								)}
							>
								{items.map((item, i) => (
									<Tabs.Tab
										key={item.title}
										value={i}
										data-part="tab"
										className={cn(
											'min-h-11 cursor-pointer text-sm text-stone-600 -outline-offset-2 not-data-active:hover:text-stone-900 focus-visible:outline-2 focus-visible:outline-current',
											pills
												? 'shrink-0 rounded-full bg-stone-100 px-4 whitespace-nowrap data-active:bg-stone-900 data-active:text-white'
												: 'group flex items-center gap-2.5 py-2 text-start data-active:font-medium data-active:text-stone-900',
											styled && 'text-emerald-900/75 not-data-active:hover:text-emerald-950',
											styled &&
												(pills
													? 'data-active:bg-emerald-950 data-active:text-[#f4efe6]'
													: 'data-active:text-emerald-950'),
											!still && 'transition-colors duration-150'
										)}
									>
										{!pills && (
											<span
												aria-hidden
												data-part="marker"
												className={cn(
													'size-1.5 shrink-0 scale-0 rounded-full bg-stone-900 group-data-active:scale-100',
													styled && 'rounded-none bg-amber-700',
													!still && 'transition-transform duration-200'
												)}
											/>
										)}
										{item.title}
									</Tabs.Tab>
								))}
							</Tabs.List>
							<Panels
								items={items}
								active={active}
								still={still}
								className={cn('text-stone-700', !pills && 'py-3', styled && 'text-emerald-900/85')}
							/>
						</Tabs.Root>
					</Promotion>
				}
				spec={
					<Spec
						summary="The names in a list down the side, the chosen one marked, its panel alongside. On a narrow pane the list becomes a row of pills."
						props={sharedProps(8, 40)}
						properties={[
							{ name: '--tabs-color', note: 'the other tabs’ text' },
							{ name: '--tabs-active-color', note: 'the chosen tab’s text' },
							{ name: '--tabs-line', note: 'the hairlines between names' },
							{ name: '--tabs-marker', note: 'the dot beside the chosen name' },
							{ name: '--tabs-pill-bg', note: 'a pill, on a narrow pane' },
							{ name: '--tabs-pill-active-bg', note: 'the chosen pill' },
							{ name: '--tabs-list-width', note: 'how wide the list is' },
							{ name: '--tabs-font', note: 'all its text' }
						]}
						parts={[
							{ name: 'list', note: 'the list, or the row of pills' },
							{ name: 'tab', note: 'one name, the button' },
							{ name: 'marker', note: 'the dot' },
							{ name: 'panel', note: 'the text beside the list' }
						]}
						css={`
							unicorn-slot {
								--tabs-active-color: #052e16;
								--tabs-line: #052e1640;
								--tabs-marker: #b45309;
								--tabs-pill-active-bg: #052e16;
								--tabs-font: Georgia, serif;
							}
						`}
						notes={[
							{
								label: 'Narrow panes',
								text: 'Under 480 pixels the list becomes a row of pills above the panel, scrolling sideways past the edge of the promotion. The designer has two looks to check.'
							},
							{
								label: 'Motion',
								text: 'The dot grows in beside the chosen name and the panel fades in. With reduced motion both change at once.'
							},
							...sharedNotes
						]}
					/>
				}
			/>
		</>
	);
}
