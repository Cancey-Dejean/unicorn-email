// Asset uploads (issue 46): what a publisher may upload, checked on the server from the file's
// own bytes, never from the name or the type the browser claims.

/** Largest asset, in bytes. Images in promotions should be far smaller. */
export const maxAssetBytes = 5 * 1024 * 1024;

/** Most bytes of assets one publisher may hold. */
export const maxPublisherAssetBytes = 250 * 1024 * 1024;

/** Most assets one publisher may hold, however small. */
export const maxPublisherAssets = 2000;

/** Longest asset name. */
export const maxAssetNameLength = 120;

/**
 * The image types allowed, by the signature their files start with. SVG isn't: opened on its
 * own, an SVG file can run script on the origin that serves it.
 */
const signatures: ReadonlyArray<{ type: string; matches: (bytes: Uint8Array) => boolean }> = [
	{
		type: 'image/png',
		matches: (b) => startsWith(b, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
	},
	{ type: 'image/jpeg', matches: (b) => startsWith(b, [0xff, 0xd8, 0xff]) },
	{ type: 'image/gif', matches: (b) => ascii(b, 0, 6) === 'GIF87a' || ascii(b, 0, 6) === 'GIF89a' },
	{ type: 'image/webp', matches: (b) => ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 12) === 'WEBP' },
	{
		type: 'image/avif',
		matches: (b) => ascii(b, 4, 8) === 'ftyp' && ['avif', 'avis'].includes(ascii(b, 8, 12))
	}
];

/** The allowed types, for the file picker and for messages. */
export const allowedAssetTypes = signatures.map((s) => s.type);

function startsWith(bytes: Uint8Array, prefix: number[]) {
	return prefix.every((value, index) => bytes[index] === value);
}

function ascii(bytes: Uint8Array, from: number, to: number) {
	return String.fromCharCode(...bytes.subarray(from, to));
}

/** The image type the bytes are, or `null` when they aren't an allowed image. */
export function sniffImageType(bytes: Uint8Array): string | null {
	return signatures.find((signature) => signature.matches(bytes))?.type ?? null;
}

/** Where an asset is served, under the deployment's HTTP actions URL. */
export const assetPath = (assetId: string) => `/assets/${assetId}`;
