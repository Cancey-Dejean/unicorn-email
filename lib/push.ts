'use client';

// This browser's side of browser notifications (issue 71): the service worker in
// `public/push-sw.js`, the browser's own permission, and its Web Push subscription, which the
// server keeps in `pushSubscriptions` to send to.

export type BrowserPermission = 'unsupported' | 'default' | 'granted' | 'denied';

export function browserPermission(): BrowserPermission {
	if (
		typeof window === 'undefined' ||
		!('serviceWorker' in navigator) ||
		!('PushManager' in window) ||
		!('Notification' in window)
	) {
		return 'unsupported';
	}
	return Notification.permission;
}

const workerPath = '/push-sw.js';

function keyBytes(base64Url: string) {
	const base64 = (base64Url + '='.repeat((4 - (base64Url.length % 4)) % 4))
		.replace(/-/g, '+')
		.replace(/_/g, '/');
	return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
}

export type BrowserSubscription = { endpoint: string; p256dh: string; auth: string };

/**
 * Asks the browser for permission (it shows its own prompt) and subscribes it. Null when the
 * person said no, or the browser can't.
 */
export async function subscribeThisBrowser(publicKey: string): Promise<BrowserSubscription | null> {
	if (browserPermission() === 'unsupported') return null;
	if ((await Notification.requestPermission()) !== 'granted') return null;
	const registration = await navigator.serviceWorker.register(workerPath, { scope: '/' });
	await navigator.serviceWorker.ready;
	const subscription =
		(await registration.pushManager.getSubscription()) ??
		(await registration.pushManager.subscribe({
			userVisibleOnly: true,
			applicationServerKey: keyBytes(publicKey)
		}));
	const json = subscription.toJSON();
	if (!json.endpoint || !json.keys?.p256dh || !json.keys.auth) return null;
	return { endpoint: json.endpoint, p256dh: json.keys.p256dh, auth: json.keys.auth };
}

/** This browser's subscription, if it has one. */
export async function thisBrowserEndpoint(): Promise<string | null> {
	if (browserPermission() !== 'granted') return null;
	const registration = await navigator.serviceWorker.getRegistration(workerPath);
	return (await registration?.pushManager.getSubscription())?.endpoint ?? null;
}

/** Stops this browser getting notifications, and returns the endpoint it had. */
export async function unsubscribeThisBrowser(): Promise<string | null> {
	if (browserPermission() === 'unsupported') return null;
	const registration = await navigator.serviceWorker.getRegistration(workerPath);
	const subscription = await registration?.pushManager.getSubscription();
	if (!subscription) return null;
	await subscription.unsubscribe();
	return subscription.endpoint;
}

export const timeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
