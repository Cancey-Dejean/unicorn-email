// A stand-in for an uploaded image: its colours at its shape, drawn as an SVG data URL, so the
// mock needs no image files.
import { cn } from '@/lib/utils';
import type { MockAsset } from './assets';

function standIn(asset: MockAsset) {
	const width = Math.round(100 * asset.ratio);
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 100"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="${asset.colors[0]}"/><stop offset="1" stop-color="${asset.colors[1]}"/></linearGradient></defs><rect width="${width}" height="100" fill="url(#g)"/></svg>`;
	return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/** Decorative: every option shows the file's name beside it. */
export function AssetImage({ asset, className }: { asset: MockAsset; className?: string }) {
	return (
		<div aria-hidden="true" className={cn('flex items-center justify-center bg-muted', className)}>
			<div
				className="size-4/5 bg-contain bg-center bg-no-repeat"
				style={{ backgroundImage: `url("${standIn(asset)}")` }}
			/>
		</div>
	);
}
