'use client';

// 27 Carousel · Option 2: A row of cards
//
// A shelf of products: cards in a row that the reader swipes or scrolls sideways, with the next
// card peeking in at the edge so it is plain there is more. Each card has its image, title, caption
// and link. Two round arrows sit beside the label above the row for readers with a mouse or
// keyboard. Cards snap into place; with reduced motion the arrows jump instead of gliding.
//
// Mobbin references (researched through the Mobbin MCP):
// - UNIQLO — https://mobbin.com/screens/4532c33a-ec94-446f-be03-1145dc85ded6
//   Taken: a row of product cards with the next one cut off at the edge, inviting a swipe.
// - Shop — https://mobbin.com/screens/c7843a19-a6c4-4874-b714-b2ed852a40ba
//   Taken: rounded cards with the image on a tinted ground and short text under it.
// - Apple Store — https://mobbin.com/screens/83209a2c-4782-4d86-b403-8be7b41a8165
//   Taken: a heading over a row of large cards, one product filling most of the width.
// - Instacart — https://mobbin.com/screens/9947fc6f-7a02-4227-8f5c-3c55834ddb59
//   Taken: small round previous and next arrows at the end of the row's heading, not over the cards.
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useRef } from 'react';
import { Controls } from '@/designs/22-template-gallery/parts/controls';
import { cn } from '@/lib/utils';
import { Page, Promotion, Spec, sharedNotes, sharedProps } from './parts/promotion';
import { scenes, slides, useCarousel } from './parts/slides';

export default function ARowOfCards() {
	const { scene, setScene, index, go, open, reported, styled, still, narrow } = useCarousel();
	const row = useRef<HTMLUListElement>(null);

	/**
	 * Scrolls the row one card forward (1) or back (-1), and the snap points line it up. The scroll
	 * handler then updates the index, so swiping and the arrows agree.
	 */
	function step(direction: 1 | -1) {
		const list = row.current;
		const [first, second] = [...(list?.children ?? [])] as HTMLElement[];
		if (!list || !first || !second) return;
		list.scrollBy({
			left: direction * (second.offsetLeft - first.offsetLeft),
			behavior: still ? 'auto' : 'smooth'
		});
	}
	/**
	 * The card nearest the start of the row is the current one, except at the end of the row,
	 * where the last cards can't reach the start and the last one counts as current.
	 */
	function onScroll() {
		const list = row.current;
		if (!list) return;
		const cards = [...list.children] as HTMLElement[];
		const atRowEnd = list.scrollLeft >= list.scrollWidth - list.clientWidth - 1;
		const nearest = atRowEnd
			? cards.length - 1
			: cards.reduce(
					(best, card, i) =>
						Math.abs(card.offsetLeft - list.offsetLeft - list.scrollLeft) <
						Math.abs(cards[best].offsetLeft - list.offsetLeft - list.scrollLeft)
							? i
							: best,
					0
				);
		if (nearest !== index) go(nearest);
	}
	const atEnd = index === slides.length - 1;
	const arrow = cn(
		'grid size-8 place-items-center rounded-full border bg-white text-stone-900 disabled:opacity-40',
		styled && 'rounded-none border-emerald-950 bg-transparent text-emerald-950'
	);

	return (
		<>
			<Controls value={scene} onChange={setScene} views={scenes} />
			<Page
				narrow={narrow}
				reported={reported}
				promotion={
					<Promotion styled={styled}>
						<section
							aria-roledescription="carousel"
							aria-label="Winter collection"
							className="flex flex-col gap-3"
						>
							<div className="flex items-center justify-between gap-3 px-6">
								<p data-part="heading" className="text-sm font-medium">
									Winter collection
								</p>
								<div className="flex gap-2">
									<button
										type="button"
										aria-label="Previous slide"
										data-part="previous"
										disabled={index === 0}
										onClick={() => step(-1)}
										className={arrow}
									>
										<ChevronLeft className="size-4" />
									</button>
									<button
										type="button"
										aria-label="Next slide"
										data-part="next"
										disabled={atEnd}
										onClick={() => step(1)}
										className={arrow}
									>
										<ChevronRight className="size-4" />
									</button>
								</div>
							</div>
							<ul
								ref={row}
								onScroll={onScroll}
								className="flex snap-x snap-mandatory scroll-px-6 [scrollbar-width:none] gap-3 overflow-x-auto px-6 pb-1"
							>
								{slides.map((s) => (
									<li
										key={s.title}
										data-part="slide"
										className={cn(
											'flex w-[72%] shrink-0 snap-start flex-col overflow-hidden rounded-xl border bg-stone-50 sm:w-[44%]',
											styled && 'rounded-none border-emerald-950/40 bg-transparent'
										)}
									>
										<div
											aria-hidden
											data-part="image"
											className={cn('aspect-[4/3] bg-gradient-to-br', styled ? s.styledArt : s.art)}
										/>
										<span className="sr-only">{s.alt}</span>
										<div className="flex flex-1 flex-col gap-1 p-3 text-start">
											<p data-part="title" className="text-sm font-medium">
												{s.title}
											</p>
											<p
												data-part="caption"
												className={cn('text-xs text-stone-600', styled && 'text-emerald-900/80')}
											>
												{s.caption}
											</p>
											<a
												href="#slide"
												data-part="link"
												onClick={(e) => {
													e.preventDefault();
													open();
												}}
												className="mt-auto pt-2 text-xs font-medium underline underline-offset-4"
											>
												{s.linkText} →
											</a>
										</div>
									</li>
								))}
							</ul>
							<p className="sr-only" aria-live="polite">
								{`Showing ${index + 1} of ${slides.length}: ${slides[index].title}`}
							</p>
						</section>
					</Promotion>
				}
				spec={
					<Spec
						summary="Cards in a row the reader swipes or scrolls, the next one peeking in, with arrows beside the label above."
						props={[
							...sharedProps,
							{
								name: 'perView',
								type: 'enum',
								note: 'How many cards show at a time on a wide pane: one and a bit (the default) or two and a bit. Narrow panes always show one and a bit.'
							}
						]}
						properties={[
							{ name: '--carousel-card-bg', note: 'card background' },
							{ name: '--carousel-control-bg', note: 'arrows' },
							{ name: '--carousel-control-fg', note: 'arrow icons' },
							{ name: '--carousel-radius', note: 'card and arrow corners' },
							{ name: '--carousel-gap', note: 'space between cards' },
							{ name: '--carousel-font', note: 'heading and card text' }
						]}
						parts={[
							{ name: 'heading', note: 'the label above the row' },
							{ name: 'slide', note: 'one card' },
							{ name: 'image', note: 'its image' },
							{ name: 'title, caption, link', note: 'its text' },
							{ name: 'previous, next', note: 'the arrows' }
						]}
						css={`
							unicorn-slot {
								--carousel-card-bg: transparent;
								--carousel-control-bg: transparent;
								--carousel-control-fg: #052e16;
								--carousel-radius: 0;
								--carousel-font: Georgia, serif;
							}
							unicorn-slot::part(slide) {
								border: 1px solid #052e1666;
							}
						`}
						notes={[
							{
								label: 'Touch',
								text: 'A native scroll with snap points, so swiping feels like the reader’s own phone. The arrows are for mouse and keyboard.'
							},
							{
								label: 'Reduced motion',
								text: 'The arrows jump to the next card instead of gliding. Swiping is the reader’s own motion and stays.'
							},
							...sharedNotes
						]}
					/>
				}
			/>
		</>
	);
}
