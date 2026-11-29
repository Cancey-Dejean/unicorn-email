'use client';

// 27 Carousel · Option 1: One slide at a time
//
// The classic slideshow: one wide image at a time, the width of the promotion, with round arrows
// over its edges and dots under it. Each slide's title, caption and link sit under the image, so
// the text never covers the picture. The arrows stop at each end rather than wrapping, and "2 of 5"
// says where the reader is. Slides slide unless the reader asks for reduced motion.
//
// Mobbin references (researched through the Mobbin MCP):
// - Expedia — https://mobbin.com/screens/b61b9d97-93dd-494a-8116-079e45d34837
//   Taken: a rounded image the width of the content, with small round arrows on its edges.
// - Navan — https://mobbin.com/screens/6044a8ab-0390-4795-8232-3b1f89c4a2a4
//   Taken: a quiet "2/43" count under the image instead of a long row of dots.
// - Unity — https://mobbin.com/screens/69d28666-3e76-47ce-9ead-a922a78f7dcc
//   Taken: dots and the count together, centred under the image.
// - Hers — https://mobbin.com/screens/460f43c8-4009-40ef-a09f-cc37eef69f5a
//   Taken: the controls kept small and low so the product photo stays the point.
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Controls } from '@/designs/22-template-gallery/parts/controls';
import { cn } from '@/lib/utils';
import { Page, Promotion, Spec, sharedNotes, sharedProps } from './parts/promotion';
import { scenes, slides, useCarousel } from './parts/slides';

export default function OneSlideAtATime() {
	const { scene, setScene, index, go, open, reported, styled, still, narrow } = useCarousel();
	const slide = slides[index];
	const arrow = cn(
		'absolute top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-stone-900 shadow-sm disabled:opacity-0',
		styled && 'rounded-none border border-emerald-950 bg-[#f4efe6] text-emerald-950 shadow-none'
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
							className="flex flex-col gap-3 px-6"
						>
							<div className="relative">
								<div
									className={cn('overflow-hidden rounded-lg', styled && 'rounded-none')}
									data-part="viewport"
								>
									<div
										className={cn('flex', !still && 'transition-transform duration-300 ease-out')}
										style={{ transform: `translateX(-${index * 100}%)` }}
									>
										{slides.map((s, i) => (
											<figure
												key={s.title}
												aria-label={`${i + 1} of ${slides.length}`}
												aria-hidden={i !== index}
												data-part="slide"
												className="w-full shrink-0"
											>
												<div
													aria-hidden
													data-part="image"
													className={cn(
														'aspect-[4/3] bg-gradient-to-br',
														styled ? s.styledArt : s.art
													)}
												/>
												<figcaption className="sr-only">{s.alt}</figcaption>
											</figure>
										))}
									</div>
								</div>
								<button
									type="button"
									aria-label="Previous slide"
									data-part="previous"
									disabled={index === 0}
									onClick={() => go(index - 1)}
									className={cn(arrow, 'start-3')}
								>
									<ChevronLeft className="size-5" />
								</button>
								<button
									type="button"
									aria-label="Next slide"
									data-part="next"
									disabled={index === slides.length - 1}
									onClick={() => go(index + 1)}
									className={cn(arrow, 'end-3')}
								>
									<ChevronRight className="size-5" />
								</button>
							</div>
							<div className="flex flex-col gap-1 text-start" aria-live="polite">
								<p data-part="title" className="font-medium">
									{slide.title}
								</p>
								<p
									data-part="caption"
									className={cn('text-sm text-stone-600', styled && 'text-emerald-900/80')}
								>
									{slide.caption}
								</p>
								<a
									href="#slide"
									data-part="link"
									onClick={(e) => {
										e.preventDefault();
										open();
									}}
									className={cn(
										'mt-1 w-fit text-sm font-medium underline underline-offset-4',
										styled && 'no-underline border-b border-emerald-950'
									)}
								>
									{slide.linkText} →
								</a>
							</div>
							<div className="flex items-center justify-center gap-3">
								<div className="flex gap-1.5">
									{slides.map((s, i) => (
										<button
											key={s.title}
											type="button"
											aria-label={`Show slide ${i + 1}: ${s.title}`}
											aria-current={i === index}
											data-part="dot"
											onClick={() => go(i)}
											className="grid size-6 place-items-center"
										>
											<span
												className={cn(
													'size-2 rounded-full bg-stone-300',
													!still && 'transition-[width] duration-200',
													i === index && 'w-5 bg-stone-900',
													styled && 'rounded-none bg-emerald-900/30',
													styled && i === index && 'bg-emerald-950'
												)}
											/>
										</button>
									))}
								</div>
								<span
									data-part="count"
									className={cn(
										'text-xs text-stone-500 tabular-nums',
										styled && 'text-emerald-900/70'
									)}
								>
									{index + 1} of {slides.length}
								</span>
							</div>
						</section>
					</Promotion>
				}
				spec={
					<Spec
						summary="One wide slide at a time, round arrows on its edges, dots and a count under it, the text below the image."
						props={sharedProps}
						properties={[
							{ name: '--carousel-control-bg', note: 'arrows' },
							{ name: '--carousel-control-fg', note: 'arrow icons' },
							{ name: '--carousel-accent', note: 'the current dot' },
							{ name: '--carousel-radius', note: 'image and arrow corners' },
							{ name: '--carousel-font', note: 'title, caption and count' }
						]}
						parts={[
							{ name: 'slide', note: 'one slide' },
							{ name: 'image', note: 'its image' },
							{ name: 'title, caption, link', note: 'the text under it' },
							{ name: 'previous, next', note: 'the arrows' },
							{ name: 'dot, count', note: 'where the reader is' }
						]}
						css={`
							unicorn-slot {
								--carousel-control-bg: #f4efe6;
								--carousel-control-fg: #052e16;
								--carousel-accent: #052e16;
								--carousel-radius: 0;
								--carousel-font: Georgia, serif;
							}
							unicorn-slot::part(previous),
							unicorn-slot::part(next) {
								border: 1px solid #052e16;
							}
						`}
						notes={[
							{
								label: 'Reduced motion',
								text: 'Slides change in place instead of sliding, and the dots don’t stretch.'
							},
							{
								label: 'Narrow',
								text: 'The same layout at any width; the arrows stay 36 pixels and the dots have 24-pixel targets.'
							},
							...sharedNotes
						]}
					/>
				}
			/>
		</>
	);
}
