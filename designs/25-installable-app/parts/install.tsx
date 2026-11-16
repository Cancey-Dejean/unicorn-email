'use client';

// Installing, for each kind of browser. Chrome, Edge and Android can install from a button in
// the page; Safari on iPhone and iPad can't, so it gets the steps instead.
import { CheckIcon, MonitorDownIcon, ShareIcon, SquarePlusIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export type Platform = 'button' | 'iphone';

/** What installing gets you, said once and reused. */
export const installPoints = [
	'Opens in its own window, from your dock or home screen',
	'Promotions you’ve opened stay readable offline',
	'Notifications arrive like any other app’s'
];

export function InstallPoints() {
	return (
		<ul className="grid gap-1.5 text-sm">
			{installPoints.map((point) => (
				<li key={point} className="flex gap-2">
					<CheckIcon className="mt-0.5 size-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
					{point}
				</li>
			))}
		</ul>
	);
}

/** The browser's own install, standing in for its prompt. */
export function useInstall() {
	const [installed, setInstalled] = useState(false);
	return { installed, install: () => setInstalled(true), reset: () => setInstalled(false) };
}

const iphoneSteps = [
	{ icon: ShareIcon, text: 'Tap Share in Safari’s toolbar.' },
	{ icon: SquarePlusIcon, text: 'Scroll down and tap Add to Home Screen.' },
	{ icon: CheckIcon, text: 'Tap Add. Unicorn Email is on your home screen.' }
];

export function IphoneSteps() {
	return (
		<ol className="grid gap-3">
			{iphoneSteps.map((step, i) => (
				<li key={step.text} className="flex items-center gap-3 text-sm">
					<span className="flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-medium tabular-nums">
						{i + 1}
					</span>
					<step.icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
					{step.text}
				</li>
			))}
		</ol>
	);
}

/** Both ways in tabs, opening on the one this browser uses. */
export function InstallWays({
	platform,
	installed,
	onInstall
}: {
	platform: Platform;
	installed: boolean;
	onInstall: () => void;
}) {
	return (
		<Tabs defaultValue={platform}>
			<TabsList className="w-full">
				<TabsTrigger value="button" className="min-w-0">
					Chrome or Edge
				</TabsTrigger>
				<TabsTrigger value="iphone" className="min-w-0">
					iPhone or iPad
				</TabsTrigger>
			</TabsList>
			<TabsContent value="button" className="grid gap-3 pt-3">
				<p className="text-sm text-muted-foreground">
					On a computer or an Android phone, your browser asks once to confirm, and Unicorn Email
					opens in its own window.
				</p>
				<Button onClick={onInstall} disabled={installed} className="justify-self-start">
					{installed ? <CheckIcon /> : <MonitorDownIcon />}
					{installed ? 'Installed' : 'Install Unicorn Email'}
				</Button>
			</TabsContent>
			<TabsContent value="iphone" className="pt-3">
				<IphoneSteps />
			</TabsContent>
		</Tabs>
	);
}
