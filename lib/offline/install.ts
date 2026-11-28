'use client';

// Installing Unicorn Email (issue 73). Chrome, Edge and Android offer an install prompt the page
// can show from a button: the browser fires `beforeinstallprompt` once, early, and the page keeps
// it until then. Safari on iPhone and iPad has no prompt; it installs from Share, Add to Home
// Screen. Once installed, and inside the installed app, there is nothing to offer.
import { useSyncExternalStore } from 'react';

type InstallPrompt = Event & {
	prompt: () => Promise<void>;
	userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

export type InstallWay =
	/** The browser can install from a button. */
	| 'button'
	/** Safari on iPhone or iPad: Share, Add to Home Screen. */
	| 'iphone'
	/** Installed, running installed, or a browser that can't install from the page. */
	| null;

let prompt: InstallPrompt | null = null;
let installed = false;
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((l) => l());

/** Listens for the browser's install events. Call once, as early as possible. */
export function listenForInstall() {
	if (typeof window === 'undefined') return;
	window.addEventListener('beforeinstallprompt', (event) => {
		event.preventDefault();
		prompt = event as InstallPrompt;
		changed();
	});
	window.addEventListener('appinstalled', () => {
		prompt = null;
		installed = true;
		changed();
	});
}

const standalone = () =>
	window.matchMedia('(display-mode: standalone)').matches ||
	(navigator as Navigator & { standalone?: boolean }).standalone === true;

const iphone = () => {
	const ua = navigator.userAgent;
	// iPadOS reports a Mac; touch points tell it apart.
	const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
	// Only Safari can add to the home screen there; other iOS browsers say CriOS, FxiOS or EdgiOS.
	return ios && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
};

function way(): InstallWay {
	if (installed || standalone()) return null;
	if (prompt) return 'button';
	return iphone() ? 'iphone' : null;
}

export function useInstallWay(): InstallWay {
	return useSyncExternalStore(
		(listener) => {
			listeners.add(listener);
			return () => listeners.delete(listener);
		},
		way,
		() => null
	);
}

/** Shows the browser's install prompt. True when the person installed. */
export async function install(): Promise<boolean> {
	if (!prompt) return false;
	const shown = prompt;
	prompt = null;
	await shown.prompt();
	const { outcome } = await shown.userChoice;
	if (outcome === 'accepted') installed = true;
	changed();
	return outcome === 'accepted';
}
