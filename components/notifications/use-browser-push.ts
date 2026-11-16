'use client';

// This browser and browser notifications (issue 71): what the browser allows, whether it is
// subscribed, and turning it on (the browser's own prompt, then saving its subscription) or off.
import { useMutation, useQuery } from 'convex/react';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { api } from '@/convex/_generated/api';
import {
	browserPermission,
	subscribeThisBrowser,
	thisBrowserEndpoint,
	unsubscribeThisBrowser,
	type BrowserPermission
} from '@/lib/push';

const permissionChanged = 'browser-notification-permission';

function subscribe(onChange: () => void) {
	window.addEventListener(permissionChanged, onChange);
	window.addEventListener('focus', onChange);
	return () => {
		window.removeEventListener(permissionChanged, onChange);
		window.removeEventListener('focus', onChange);
	};
}

/** What turning this browser on came to. */
export type EnableResult = 'on' | 'denied' | 'unsupported' | 'unavailable';

export function useBrowserPush() {
	const permission = useSyncExternalStore<BrowserPermission>(
		subscribe,
		browserPermission,
		() => 'unsupported'
	);
	const publicKey = useQuery(api.notifications.pushPublicKey);
	const save = useMutation(api.notifications.savePushSubscription);
	const remove = useMutation(api.notifications.removePushSubscription);
	const [subscribed, setSubscribed] = useState(false);

	useEffect(() => {
		let current = true;
		void thisBrowserEndpoint().then((endpoint) => {
			if (current) setSubscribed(endpoint !== null);
		});
		return () => {
			current = false;
		};
	}, [permission]);

	async function enable(): Promise<EnableResult> {
		if (permission === 'unsupported') return 'unsupported';
		if (!publicKey) return 'unavailable';
		const subscription = await subscribeThisBrowser(publicKey).catch(() => null);
		window.dispatchEvent(new Event(permissionChanged));
		if (subscription === null) return browserPermission() === 'denied' ? 'denied' : 'unavailable';
		await save(subscription);
		setSubscribed(true);
		return 'on';
	}

	async function disable() {
		const endpoint = await unsubscribeThisBrowser().catch(() => null);
		if (endpoint) await remove({ endpoint });
		setSubscribed(false);
	}

	return { permission, subscribed, ready: publicKey !== undefined, enable, disable };
}
