'use client';

// Install app, in the inbox header (issue 73, design 25 option 1). Shown only where installing is
// possible and not done yet: a button that opens the browser's own prompt on Chrome, Edge and
// Android, and the Share, Add to Home Screen steps in Safari on iPhone and iPad.
import { CheckIcon, MonitorDownIcon, ShareIcon, SquarePlusIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { install, useInstallWay } from '@/lib/offline/install';

const points = [
	'Opens in its own window, from your dock or home screen',
	'Promotions you’ve opened stay readable offline',
	'Notifications arrive like any other app’s'
];

const iphoneSteps = [
	{ icon: ShareIcon, text: 'Tap Share in Safari’s toolbar.' },
	{ icon: SquarePlusIcon, text: 'Scroll down and tap Add to Home Screen.' },
	{ icon: CheckIcon, text: 'Tap Add. Unicorn Email is on your home screen.' }
];

export function InstallApp() {
	const way = useInstallWay();
	const [open, setOpen] = useState(false);
	if (way === null) return null;
	return (
		<Popover open={open} onOpenChange={setOpen}>
			<PopoverTrigger render={<Button variant="ghost" size="sm" className="shrink-0" />}>
				<MonitorDownIcon />
				<span className="sr-only sm:not-sr-only">Install app</span>
			</PopoverTrigger>
			<PopoverContent align="end" className="grid w-80 gap-3">
				<div className="grid gap-1">
					<h2 className="font-medium">Install Unicorn Email</h2>
					<p className="text-sm text-muted-foreground">It’s this inbox, in a window of its own.</p>
				</div>
				<ul className="grid gap-1.5 text-sm">
					{points.map((point) => (
						<li key={point} className="flex gap-2">
							<CheckIcon
								className="mt-0.5 size-4 shrink-0 text-emerald-700 dark:text-emerald-400"
								aria-hidden="true"
							/>
							{point}
						</li>
					))}
				</ul>
				{way === 'button' ? (
					<>
						<p className="text-sm text-muted-foreground">
							Your browser asks once to confirm, and Unicorn Email opens in its own window.
						</p>
						<Button
							className="justify-self-start"
							onClick={() => {
								setOpen(false);
								install().catch((error: unknown) => console.error('Could not install', error));
							}}
						>
							<MonitorDownIcon />
							Install Unicorn Email
						</Button>
					</>
				) : (
					<ol className="grid gap-3" aria-label="Add to your home screen">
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
				)}
			</PopoverContent>
		</Popover>
	);
}
