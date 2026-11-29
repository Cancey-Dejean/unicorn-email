'use client';

// 27 Carousel · Option 3: A big image with thumbnails
//
// A product gallery: one large image with the count in its corner, and a strip of thumbnails under
// it, each a button that shows its slide. The reader sees every piece at once and goes straight to
// the one they want. The current thumbnail is outlined. Small arrows on the image
// step through in order. The title, caption and link sit under the thumbnails.
//
// Mobbin references (researched through the Mobbin MCP):
// - Etsy — https://mobbin.com/screens/6e8d5e11-bf80-482a-8f64-cb5d9e8f3008
//   Taken: thumbnails beside the main image as a way in, with round arrows on the image too.
// - lululemon — https://mobbin.com/screens/5cc6a179-a109-42a1-a165-030d2737e18a
//   Taken: a row of small thumbnails under the image, the current one marked.
// - Dollar Shave Club — https://mobbin.com/screens/1ff8560b-a81e-44f1-a8e0-52380d67bd9e
//   Taken: square thumbnails in an even strip the width of the image.
// - adidas — https://mobbin.com/screens/da4350ea-1c88-4c41-b22b-ff7d07408ee0
//   Taken: plain square arrows and a thumbnail strip, with the image doing the talking.
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Controls } from '@/designs/22-template-gallery/parts/controls';
import { cn } from '@/lib/utils';
import { Page, Promotion, Spec, sharedNotes, sharedProps } from './parts/promotion';
import { scenes, slides, useCarousel } from './parts/slides';

export default function BigImageWithThumbnails() {
	const { scene, setScene, index, go, open, reported, styled, still, narrow } = useCarousel();
	const slide = slides[index];
	const arrow = cn(
		'grid size-8 place-items-center rounded-md bg-white/90 text-stone-900 disabled:opacity-0',
		styled && 'rounded-none border border-emerald-950 bg-[#f4efe6] text-emerald-950'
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
							<figure
								aria-label={`${index + 1} of ${slides.length}`}
								data-part="slide"
								className={cn('relative overflow-hidden rounded-lg', styled && 'rounded-none')}
							>
								<div
									key={index}
									aria-hidden
									data-part="image"
									className={cn(
										'aspect-[4/3] bg-gradient-to-br',
										styled ? slide.styledArt : slide.art,
										!still && 'animate-in fade-in duration-300'
									)}
								/>
								<figcaption className="sr-only">{slide.alt}</figcaption>
								<span
									data-part="count"
									className={cn(
										'absolute end-3 top-3 rounded-full bg-black/60 px-2 py-0.5 text-xs text-white tabular-nums',
										styled && 'rounded-none bg-emerald-950'
									)}
								>
									{index + 1} / {slides.length}
								</span>
								<div className="absolute inset-x-3 bottom-3 flex justify-between">
									<button
										type="button"
										aria-label="Previous slide"
										data-part="previous"
										disabled={index === 0}
										onClick={() => go(index - 1)}
										className={arrow}
									>
										<ChevronLeft className="size-4" />
									</button>
									<button
										type="button"
										aria-label="Next slide"
										data-part="next"
										disabled={index === slides.length - 1}
										onClick={() => go(index + 1)}
										className={arrow}
									>
										<ChevronRight className="size-4" />
									</button>
								</div>
							</figure>
							<div className="grid grid-cols-5 gap-2">
								{slides.map((s, i) => (
									<button
										key={s.title}
										type="button"
										aria-label={`Show slide ${i + 1}: ${s.title}`}
										aria-current={i === index}
										data-part="thumbnail"
										onClick={() => go(i)}
										className={cn(
											'flex flex-col gap-1 rounded-md p-0.5 outline-offset-2',
											i === index && 'ring-2 ring-stone-900',
											styled && 'rounded-none',
											styled && i === index && 'ring-emerald-950'
										)}
									>
										<span
											aria-hidden
											className={cn(
												'aspect-square w-full rounded bg-gradient-to-br',
												styled ? s.styledArt : s.art,
												styled && 'rounded-none',
												i !== index && 'opacity-70'
											)}
										/>
									</button>
								))}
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
						</section>
					</Promotion>
				}
				spec={
					<Spec
						summary="One large image with its count, a strip of thumbnails to jump to any slide, and the text under them."
						props={sharedProps}
						properties={[
							{ name: '--carousel-control-bg', note: 'arrows and count' },
							{ name: '--carousel-control-fg', note: 'arrow icons and count' },
							{ name: '--carousel-accent', note: 'the current thumbnail’s outline' },
							{ name: '--carousel-radius', note: 'image and thumbnail corners' },
							{ name: '--carousel-font', note: 'title, caption and count' }
						]}
						parts={[
							{ name: 'slide', note: 'the large image’s frame' },
							{ name: 'image', note: 'the large image' },
							{ name: 'thumbnail', note: 'one thumbnail button' },
							{ name: 'title, caption, link', note: 'the text under them' },
							{ name: 'previous, next, count', note: 'on the image' }
						]}
						css={`
							unicorn-slot {
								--carousel-control-bg: #f4efe6;
								--carousel-control-fg: #052e16;
								--carousel-accent: #052e16;
								--carousel-radius: 0;
								--carousel-font: Georgia, serif;
							}
						`}
						notes={[
							{
								label: 'Reduced motion',
								text: 'The new image appears at once instead of fading in.'
							},
							{
								label: 'Images',
								text: 'Each thumbnail is its slide’s own image, scaled down, so nothing extra is uploaded and every image loads with the promotion.'
							},
							{
								label: 'Narrow',
								text: 'Up to five thumbnails a row; with more than five slides the strip wraps to a second row.'
							},
							...sharedNotes
						]}
					/>
				}
			/>
		</>
	);
}
