'use client';

// The draft as readers would see it: the interactive version with its components mounted, or
// the static version. In the app this is the interactive frame on the third origin, running the
// real runtime against a draft link; here the components are drawn in React.
import { ChevronDownIcon, ImageIcon, OctagonXIcon, TriangleAlertIcon } from 'lucide-react';
import { publishers } from '@/designs/mock/data';
import { cn } from '@/lib/utils';
import {
	catalogEntry,
	now,
	type AccordionProps,
	type CarouselProps,
	type CountdownProps,
	type PreviewMode,
	type Studio
} from './state';

const publisher = publishers.alderOak;

export function Preview({
	studio,
	mode = studio.preview,
	outline,
	onSelect,
	label
}: {
	studio: Studio;
	/** Which version to draw; the studio's own choice unless given. */
	mode?: PreviewMode;
	/** Draws a labelled outline around each component, for choosing one in the preview. */
	outline?: boolean;
	onSelect?: (index: number) => void;
	label?: string;
}) {
	const { runtime, reducedMotion } = studio;
	const showStatic = mode === 'static' || runtime.state === 'fallback';

	if (showStatic && studio.fallback.trim() === '')
		return (
			<div className="grid h-full min-h-80 place-items-center p-8 text-center">
				<div className="flex max-w-xs flex-col items-center gap-2">
					<TriangleAlertIcon className="size-5 text-muted-foreground" />
					<p className="text-sm font-medium">No static version yet</p>
					<p className="text-sm text-muted-foreground">
						Readers without script would see nothing. Write one before publishing.
					</p>
				</div>
			</div>
		);

	const slot = (index: number) => {
		const item = studio.placed[index];
		if (!item) return null;
		const body =
			runtime.state === 'refused' ? (
				<div className="h-10" />
			) : item.name === 'countdown' ? (
				<Countdown props={item.props} still={reducedMotion} />
			) : item.name === 'accordion' ? (
				<Accordion props={item.props} still={reducedMotion} />
			) : (
				<Carousel props={item.props} />
			);
		if (!outline) return body;
		const problem = studio.problems.some((p) => p.component === index && p.level === 'blocking');
		return (
			<button
				type="button"
				onClick={() => onSelect?.(index)}
				aria-pressed={studio.selected === index}
				aria-label={`Component ${index + 1}, ${catalogEntry(item.name).title}: edit its props`}
				className={cn(
					'group/slot relative block w-full rounded-md text-start outline-2 outline-offset-4 outline-transparent outline-dashed hover:outline-sky-400',
					studio.selected === index && 'outline-sky-500 outline-solid',
					problem && 'outline-red-500 hover:outline-red-500'
				)}
			>
				<span
					className={cn(
						'absolute -top-7 start-0 z-10 rounded-sm bg-sky-500 px-1.5 py-0.5 font-mono text-[11px] text-white opacity-0 group-hover/slot:opacity-100',
						studio.selected === index && 'opacity-100',
						problem && 'bg-red-600 opacity-100'
					)}
				>
					{item.name}@{item.version}
				</span>
				<span className="pointer-events-none block">{body}</span>
			</button>
		);
	};

	// Components past the second sit just above the button, where `insert` puts their slots.
	const extra = studio.placed.slice(2).map((_, i) => (
		<div key={i + 2} className="px-6 pt-5">
			{slot(i + 2)}
		</div>
	));

	return (
		<article
			aria-label={label ?? (showStatic ? 'Static version' : 'Interactive version')}
			className="bg-white text-stone-900"
			data-unicorn-runtime={showStatic ? undefined : runtime.state}
		>
			<header className="flex items-center gap-2 px-6 pt-5">
				<span
					aria-hidden
					className={cn(
						'grid size-8 place-items-center rounded-full bg-gradient-to-br text-xs font-semibold text-white',
						publisher.art
					)}
				>
					{publisher.initials}
				</span>
				<span className="text-sm font-medium">{publisher.name}</span>
			</header>
			<div className="flex flex-col gap-1.5 px-6 pt-5 text-center">
				<h1 className="text-2xl font-semibold text-balance">The Winter Collection, 30% off</h1>
				<p className="text-sm text-stone-600">Made to order in oak, walnut and ash.</p>
			</div>
			{showStatic ? (
				<StaticBody />
			) : (
				<>
					<div className="px-6 pt-5">{slot(0)}</div>
					<p className="px-6 pt-5 text-center text-sm text-stone-600">
						Every piece is built in our workshop in Vermont.
					</p>
					<div className="px-6 pt-5">{slot(1)}</div>
					{extra}
				</>
			)}
			<div className="flex justify-center px-6 py-7">
				<span className="rounded-md bg-stone-900 px-5 py-2.5 text-sm font-medium text-white">
					Shop the collection
				</span>
			</div>
			<footer className="border-t px-6 py-4 text-xs text-stone-500">
				Free delivery on orders over $800.
			</footer>
		</article>
	);
}

function StaticBody() {
	return (
		<div className="flex flex-col gap-3 px-6 pt-5 text-sm">
			<p className="text-center font-medium">Sale ends 31 December at midnight.</p>
			<p className="text-center text-stone-600">Every piece is built in our workshop in Vermont.</p>
			<h2 className="pt-2 font-medium">Before you order</h2>
			<div>
				<h3 className="font-medium">How long does a made-to-order piece take?</h3>
				<p className="text-stone-700">
					Six to eight weeks. We send a photo from the workshop before it ships.
				</p>
			</div>
			<div>
				<h3 className="font-medium">What does delivery cost?</h3>
				<p className="text-stone-700">
					Free on orders over $800; otherwise $45 for a chair and $120 for a table.
				</p>
			</div>
		</div>
	);
}

function Countdown({ props, still }: { props: CountdownProps; still: boolean }) {
	const left = Math.max(0, new Date(props.endsAt).getTime() - now.getTime());
	if (left === 0)
		return <p className="text-center text-sm font-medium text-stone-700">{props.endedText}</p>;
	const units = [
		['days', Math.floor(left / 86_400_000)],
		['hours', Math.floor(left / 3_600_000) % 24],
		['minutes', Math.floor(left / 60_000) % 60],
		['seconds', Math.floor(left / 1000) % 60]
	] as const;
	const shown = props.units === 'minutes' ? units.slice(0, 3) : units;
	return (
		<div className="flex flex-col items-center gap-2">
			<p className="text-sm font-medium">{props.label}</p>
			<div className="flex gap-2">
				{shown.map(([unit, value]) => (
					<div
						key={unit}
						className="flex w-16 flex-col items-center rounded-lg bg-stone-900 py-2 text-white"
					>
						<span
							className={cn(
								'text-2xl font-semibold tabular-nums',
								!still && unit === 'seconds' && 'animate-pulse'
							)}
						>
							{String(value).padStart(2, '0')}
						</span>
						<span className="text-[11px] text-stone-300">{unit}</span>
					</div>
				))}
			</div>
		</div>
	);
}

function Accordion({ props, still }: { props: AccordionProps; still: boolean }) {
	return (
		<section className="flex flex-col gap-2" aria-label={props.label || undefined}>
			{props.label ? <h2 className="pb-1 text-sm font-medium">{props.label}</h2> : null}
			{props.items.map((item, i) => (
				<details
					key={i}
					open={props.openFirst && i === 0}
					className="group rounded-xl border border-stone-200 bg-white open:border-amber-200 open:bg-amber-50"
				>
					<summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-4 py-3 text-sm font-medium [&::-webkit-details-marker]:hidden">
						{item.title || <span className="text-stone-400 italic">Untitled question</span>}
						<ChevronDownIcon
							aria-hidden
							className={cn(
								'size-4 shrink-0 text-stone-500 group-open:rotate-180',
								!still && 'transition-transform duration-200'
							)}
						/>
					</summary>
					<RichText html={item.body} />
				</details>
			))}
		</section>
	);
}

/** An answer. In the app it is rich text, sanitized when stored; the mock keeps plain text. */
function RichText({ html }: { html: string }) {
	return <p className="px-4 pb-4 text-sm leading-relaxed text-stone-700">{html}</p>;
}

function Carousel({ props }: { props: CarouselProps }) {
	return (
		<section className="flex flex-col gap-2" aria-label={props.label}>
			<p className="text-sm font-medium">{props.label}</p>
			<div className="flex gap-3 overflow-hidden">
				{props.slides.map((slide) => (
					<div key={slide.title} className="w-3/4 shrink-0 overflow-hidden rounded-xl border">
						<div className="grid aspect-video place-items-center bg-stone-100 text-stone-400">
							<ImageIcon className="size-6" />
						</div>
						<p className="px-3 py-2 text-sm font-medium">{slide.title}</p>
					</div>
				))}
			</div>
		</section>
	);
}

/** One line saying what the runtime did, as the preview reports it. */
export function RuntimeLine({ studio, className }: { studio: Studio; className?: string }) {
	const { runtime } = studio;
	if (studio.preview === 'static')
		return (
			<p className={cn('text-xs text-muted-foreground', className)}>
				Static version: what readers see without script.
			</p>
		);
	return (
		<p
			className={cn(
				'flex items-center gap-1.5 text-xs',
				runtime.state === 'mounted' ? 'text-muted-foreground' : 'text-foreground',
				className
			)}
		>
			{runtime.state === 'mounted' ? (
				<>
					<span aria-hidden className="size-1.5 rounded-full bg-emerald-500" />
					{runtime.count} {runtime.count === 1 ? 'component' : 'components'} running
					{studio.reducedMotion ? ', reduced motion' : ''}
				</>
			) : runtime.state === 'refused' ? (
				<>
					<OctagonXIcon className="size-3.5 text-destructive" />
					Refused: {runtime.reason}
				</>
			) : (
				<>
					<TriangleAlertIcon className="size-3.5 text-amber-600" />
					{runtime.reason}
				</>
			)}
		</p>
	);
}
