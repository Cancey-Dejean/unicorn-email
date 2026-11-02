// Mock assets and the behaviour the three options share: uploading (with progress and the
// server's checks), copying a reference, and deleting.
import { useRef, useState } from 'react';

export type MockAsset = {
	id: string;
	name: string;
	type: 'PNG' | 'JPEG' | 'GIF' | 'WebP';
	/** Bytes. */
	size: number;
	uploaded: string;
	/** Published promotions that show it; these can't be deleted. */
	publishedIn: number;
	/** Drafts that use it. */
	draftsIn: number;
	/** Two colours for the stand-in image. */
	colors: [string, string];
	/** Width over height, for the stand-in image. */
	ratio: number;
};

export const mockAssets: MockAsset[] = [
	{
		id: 'k57f1',
		name: 'walnut-side-table.jpg',
		type: 'JPEG',
		size: 412_000,
		uploaded: 'Today, 9:41 AM',
		publishedIn: 0,
		draftsIn: 1,
		colors: ['#7c4a2d', '#d6b38a'],
		ratio: 4 / 3
	},
	{
		id: 'k57f2',
		name: 'autumn-table-hero.jpg',
		type: 'JPEG',
		size: 865_000,
		uploaded: 'Oct 21',
		publishedIn: 1,
		draftsIn: 0,
		colors: ['#f59e0b', '#ea580c'],
		ratio: 16 / 9
	},
	{
		id: 'k57f3',
		name: 'spindle-chair.png',
		type: 'PNG',
		size: 238_000,
		uploaded: 'Oct 21',
		publishedIn: 1,
		draftsIn: 1,
		colors: ['#fde68a', '#facc15'],
		ratio: 1
	},
	{
		id: 'k57f4',
		name: 'long-bench.webp',
		type: 'WebP',
		size: 96_000,
		uploaded: 'Oct 20',
		publishedIn: 1,
		draftsIn: 0,
		colors: ['#fed7aa', '#fb923c'],
		ratio: 1
	},
	{
		id: 'k57f5',
		name: 'alder-oak-logo.png',
		type: 'PNG',
		size: 18_000,
		uploaded: 'Oct 9',
		publishedIn: 3,
		draftsIn: 2,
		colors: ['#1c1917', '#57534e'],
		ratio: 3 / 1
	},
	{
		id: 'k57f6',
		name: 'workshop-loop.gif',
		type: 'GIF',
		size: 1_920_000,
		uploaded: 'Oct 2',
		publishedIn: 0,
		draftsIn: 0,
		colors: ['#a8a29e', '#e7e5e4'],
		ratio: 4 / 3
	}
];

/** The stable URL the real asset route serves. */
export const assetUrl = (asset: MockAsset) =>
	`https://assets.unicorn-email.example/assets/${asset.id}`;

/** What Copy pastes into the HTML. */
export const imgTag = (asset: MockAsset) => `<img src="${assetUrl(asset)}" alt="">`;

export const formatSize = (bytes: number) =>
	bytes >= 1_000_000 ? `${(bytes / 1_000_000).toFixed(1)} MB` : `${Math.round(bytes / 1000)} KB`;

export const usedIn = (asset: MockAsset) => {
	const count = asset.publishedIn + asset.draftsIn;
	return count === 0
		? 'Not used yet'
		: `Used in ${count} ${count === 1 ? 'promotion' : 'promotions'}`;
};

/** A file on its way up, then checked by the server. */
export type Upload = { id: string; name: string; progress: number };

/** Why a file was refused, in the words the real screen will use. */
export type Refusal = { name: string; reason: string };

/** The demo files the Upload button "picks": two images and one the server refuses. */
const demoFiles = [
	{ name: 'tasting-notes.png', size: 340_000, ok: true },
	{
		name: 'menu.svg',
		size: 4_000,
		ok: false,
		reason: 'SVG isn’t supported. Export it as PNG or WebP.'
	},
	{ name: 'harvest-banner.jpg', size: 620_000, ok: true }
];

export const allowedTypesText = 'PNG, JPEG, GIF, WebP or AVIF, up to 5 MB each';

export function useAssetLibrary() {
	const [assets, setAssets] = useState(mockAssets);
	const [uploads, setUploads] = useState<Upload[]>([]);
	const [refusals, setRefusals] = useState<Refusal[]>([]);
	const [copied, setCopied] = useState<string | null>(null);
	const next = useRef(0);

	/** Simulates picking or dropping files: each climbs to 100%, then is checked. */
	function upload() {
		setRefusals([]);
		for (const file of demoFiles) {
			const id = `u${next.current++}`;
			setUploads((list) => [...list, { id, name: file.name, progress: 0 }]);
			let progress = 0;
			const timer = setInterval(() => {
				progress = Math.min(100, progress + 15 + Math.random() * 20);
				setUploads((list) => list.map((u) => (u.id === id ? { ...u, progress } : u)));
				if (progress < 100) return;
				clearInterval(timer);
				setUploads((list) => list.filter((u) => u.id !== id));
				if (!file.ok) {
					setRefusals((list) => [...list, { name: file.name, reason: file.reason! }]);
					return;
				}
				setAssets((list) => [
					{
						id,
						name: file.name,
						type: file.name.endsWith('.png') ? 'PNG' : 'JPEG',
						size: file.size,
						uploaded: 'Just now',
						publishedIn: 0,
						draftsIn: 0,
						colors: ['#d6d3d1', '#a8a29e'],
						ratio: 3 / 2
					},
					...list
				]);
			}, 250);
		}
	}

	function copy(text: string, what: string) {
		void navigator.clipboard?.writeText(text).catch(() => {});
		setCopied(what);
		setTimeout(() => setCopied(null), 1600);
	}

	return {
		assets,
		uploads,
		refusals,
		dismissRefusals: () => setRefusals([]),
		upload,
		remove: (id: string) => setAssets((list) => list.filter((a) => a.id !== id)),
		copied,
		copyUrl: (asset: MockAsset) => copy(assetUrl(asset), `URL of ${asset.name}`),
		copyTag: (asset: MockAsset) => copy(imgTag(asset), `<img> for ${asset.name}`)
	};
}

export type AssetLibrary = ReturnType<typeof useAssetLibrary>;
