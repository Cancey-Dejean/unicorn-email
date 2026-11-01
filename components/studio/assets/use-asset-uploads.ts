'use client';

// Uploading images (issue 46), shared by the Assets page and the editor's Images panel. Files
// that can't pass are refused before they're sent; the server checks every file's bytes again
// on `register`, which is what decides.
import { useAction, useMutation } from 'convex/react';
import { ConvexError } from 'convex/values';
import { useState } from 'react';
import { api } from '@/convex/_generated/api';
import type { Id } from '@/convex/_generated/dataModel';
import { allowedAssetTypes, maxAssetBytes } from '@/convex/lib/assets';
import { rateLimitRefusal } from '@/lib/rate-limits';

export type Upload = { id: number; name: string; progress: number };
export type Refusal = { name: string; reason: string };

export const allowedTypesText = 'PNG, JPEG, GIF, WebP or AVIF, up to 5 MB each';

const megabytes = (bytes: number) => `${(bytes / 1_000_000).toFixed(1)} MB`;

/** Why the file can't be uploaded, judged from what the browser says about it; or null. */
function precheck(file: File): string | null {
	if (file.type === 'image/svg+xml') return 'SVG isn’t supported. Export it as PNG or WebP.';
	if (!allowedAssetTypes.includes(file.type)) {
		return 'That isn’t a supported image. Use PNG, JPEG, GIF, WebP or AVIF.';
	}
	if (file.size > maxAssetBytes) {
		return `It’s ${megabytes(file.size)}; images can be up to 5 MB.`;
	}
	return null;
}

/** The server's refusal in the same words. */
function serverReason(error: unknown): string {
	const code = error instanceof ConvexError ? (error.data as { code?: string }).code : null;
	if (code === 'UNSUPPORTED_TYPE') {
		return 'Its contents aren’t a supported image. Use PNG, JPEG, GIF, WebP or AVIF.';
	}
	if (code === 'TOO_LARGE') return 'It’s larger than 5 MB.';
	if (code === 'QUOTA_EXCEEDED') {
		return 'Your publisher’s image storage is full. Delete images you no longer need.';
	}
	return rateLimitRefusal(error) ?? 'It couldn’t be uploaded. Check your connection and try again.';
}

/** POSTs the file to a Convex upload URL, reporting progress, and returns its storage ID. */
function send(url: string, file: File, onProgress: (percent: number) => void) {
	return new Promise<Id<'_storage'>>((resolve, reject) => {
		// XMLHttpRequest rather than fetch: only it reports upload progress.
		const request = new XMLHttpRequest();
		request.open('POST', url);
		request.setRequestHeader('Content-Type', file.type);
		request.upload.addEventListener('progress', (event) => {
			if (event.lengthComputable) onProgress((event.loaded / event.total) * 100);
		});
		request.addEventListener('load', () => {
			if (request.status >= 200 && request.status < 300) {
				resolve((JSON.parse(request.responseText) as { storageId: Id<'_storage'> }).storageId);
			} else reject(new Error(`Upload failed with ${request.status}`));
		});
		request.addEventListener('error', () => reject(new Error('Upload failed')));
		request.send(file);
	});
}

let nextUploadId = 0;

export function useAssetUploads(publisherId: Id<'publishers'> | undefined) {
	const generateUploadUrl = useMutation(api.assets.generateUploadUrl);
	const register = useAction(api.assets.register);
	const [uploads, setUploads] = useState<Upload[]>([]);
	const [refusals, setRefusals] = useState<Refusal[]>([]);

	async function uploadOne(file: File) {
		if (!publisherId) return;
		const id = nextUploadId++;
		const setProgress = (progress: number) =>
			setUploads((list) => list.map((u) => (u.id === id ? { ...u, progress } : u)));
		setUploads((list) => [...list, { id, name: file.name, progress: 0 }]);
		try {
			const url = await generateUploadUrl({ publisherId });
			const storageId = await send(url, file, setProgress);
			setProgress(100);
			await register({ publisherId, storageId, name: file.name });
		} catch (error) {
			console.error(`Could not upload ${file.name}`, error);
			setRefusals((list) => [...list, { name: file.name, reason: serverReason(error) }]);
		} finally {
			setUploads((list) => list.filter((u) => u.id !== id));
		}
	}

	/** Uploads each file that passes the checks, side by side; the rest are refused at once. */
	function uploadFiles(files: Iterable<File>) {
		const refused: Refusal[] = [];
		const accepted: File[] = [];
		for (const file of files) {
			const reason = precheck(file);
			if (reason) refused.push({ name: file.name, reason });
			else accepted.push(file);
		}
		setRefusals(refused);
		return Promise.all(accepted.map(uploadOne));
	}

	return { uploads, refusals, dismissRefusals: () => setRefusals([]), uploadFiles };
}

export type AssetUploads = ReturnType<typeof useAssetUploads>;
