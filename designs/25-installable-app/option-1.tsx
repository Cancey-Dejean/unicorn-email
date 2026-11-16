'use client';

// 25 Installable app · Option 1: Kept as you read
//
// Nothing to manage. Every promotion you open is kept on this device, quietly. Install sits in
// the header as one button, opening a short popover with what you get. Offline, a bar under the
// folders says so; promotions you haven't opened stay in the list, greyed, saying they aren't on
// this device. Changes you make offline wait with the row, and the bar counts them; when the
// connection is back, the bar says they synced.
//
// Mobbin references (researched through the Mobbin MCP):
// - Base — https://mobbin.com/screens/54a9d37e-f506-441e-a095-3948604f9df1
//   Taken: install offered small and out of the way, never blocking the page.
// - Podia — https://mobbin.com/screens/9aa533e5-2042-4aaf-9470-097fef5f080c
//   Taken: a plain bar inside the page saying you're disconnected and what that means.
// - Docusign — https://mobbin.com/screens/42948b73-a83c-40c0-819c-6f96133201dc
//   Taken: "Sync pending" on the row itself, so you see which change is waiting.
// - Matter — https://mobbin.com/screens/a74513f3-68dd-43b9-91ba-a3285a271b7d
//   Taken: a short note when syncing finishes, then out of the way.
import { CloudOffIcon, CloudUploadIcon, MonitorDownIcon, RefreshCwIcon, XIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { InboxShell } from '@/designs/02-inbox/parts/inbox-shell';
import { folders, isFolder } from '@/designs/02-inbox/parts/inbox-state';
import { Controls } from '@/designs/22-template-gallery/parts/controls';
import { InstallPoints, InstallWays, useInstall } from './parts/install';
import { useOfflineInbox } from './parts/offline-state';
import { OfflineTable } from './parts/offline-table';
import { ReaderSheet } from './parts/reader-sheet';

type View = 'online' | 'install' | 'offline' | 'back';

export default function KeptAsYouRead() {
	const state = useOfflineInbox();
	const { inbox } = state;
	const install = useInstall();
	const [view, setView] = useState<View>('online');
	const [installOpen, setInstallOpen] = useState(false);

	function show(next: View) {
		setView(next);
		inbox.close();
		setInstallOpen(false);
		// After this click, or the popover takes it as a click outside and closes.
		if (next === 'install') setTimeout(() => setInstallOpen(true), 0);
		if (next === 'offline') state.goOffline(1);
		else if (next === 'back') state.cameBack(2);
		else {
			if (!state.online) state.cameBack(0);
			state.dismissSynced();
		}
	}

	return (
		<>
			<Controls
				value={view}
				onChange={show}
				views={[
					{ value: 'online', label: 'Online' },
					{ value: 'install', label: 'Install' },
					{ value: 'offline', label: 'Offline' },
					{ value: 'back', label: 'Back online' }
				]}
			/>
			<InboxShell
				actions={
					install.installed ? null : (
						<Popover open={installOpen} onOpenChange={setInstallOpen}>
							<PopoverTrigger render={<Button variant="ghost" size="sm" />}>
								<MonitorDownIcon />
								Install app
							</PopoverTrigger>
							<PopoverContent align="end" className="grid w-80 gap-3">
								<div className="grid gap-1">
									<h2 className="font-medium">Install Unicorn Email</h2>
									<p className="text-sm text-muted-foreground">
										It’s this inbox, in a window of its own.
									</p>
								</div>
								<InstallPoints />
								<InstallWays
									platform="button"
									installed={install.installed}
									onInstall={() => {
										install.install();
										setInstallOpen(false);
									}}
								/>
							</PopoverContent>
						</Popover>
					)
				}
			>
				<nav aria-label="Folders" className="flex h-12 shrink-0 items-center border-b px-4">
					<Tabs
						value={inbox.folder}
						onValueChange={(value) => isFolder(value) && inbox.setFolder(value)}
					>
						<TabsList>
							{folders.map((f) => (
								<TabsTrigger key={f.value} value={f.value}>
									{f.label}{' '}
									<span className="text-muted-foreground tabular-nums">{inbox.count(f.value)}</span>
								</TabsTrigger>
							))}
						</TabsList>
					</Tabs>
				</nav>

				{!state.online ? (
					<output className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 border-b bg-muted/60 px-4 py-2.5 text-sm">
						<CloudOffIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
						<p className="min-w-0 flex-1">
							<span className="font-medium">You’re offline.</span>{' '}
							<span className="text-muted-foreground">
								Promotions you’ve opened are on this device and still open.
							</span>
						</p>
						{state.waiting.length ? (
							<span className="inline-flex items-center gap-1 text-muted-foreground">
								<CloudUploadIcon className="size-4" aria-hidden="true" />
								{state.waiting.length} {state.waiting.length === 1 ? 'change' : 'changes'} will sync
								when you’re back
							</span>
						) : null}
					</output>
				) : state.synced ? (
					<output className="flex shrink-0 items-center gap-3 border-b bg-emerald-50 px-4 py-2 text-sm text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100">
						<RefreshCwIcon className="size-4 shrink-0" aria-hidden="true" />
						<p className="flex-1">
							Back online. {state.synced} {state.synced === 1 ? 'change' : 'changes'} synced.
						</p>
						<Button
							variant="ghost"
							size="icon-sm"
							aria-label="Dismiss"
							onClick={state.dismissSynced}
						>
							<XIcon />
						</Button>
					</output>
				) : null}

				<OfflineTable state={state} rows={inbox.visible} />
				<ReaderSheet state={state} />
			</InboxShell>
		</>
	);
}
