'use client';

// 25 Installable app · Option 3: A sync status in the header
//
// One small status in the header says where you stand: Up to date, or Offline with how many
// changes are waiting. It opens a panel with the connection, what's on this device and its size,
// each waiting change, and when it last synced. Offline, the list shows only what's on this
// device, with a line saying why the rest are missing. Get the app opens a dialog with the steps
// for each browser, Safari on iPhone included.
//
// Mobbin references (researched through the Mobbin MCP):
// - Crouton — https://mobbin.com/screens/2ec1d29c-8a03-4e15-9022-bdbc2c9de4dd
//   Taken: sync status as a short list: account, storage, items in the cloud, items on device.
// - talabat — https://mobbin.com/screens/2f68839e-8d97-493c-934f-6d0a0686860b
//   Taken: numbered steps for adding to the iPhone home screen, one action each.
// - Arc Search — https://mobbin.com/screens/6f3c045d-a951-49f7-9abd-b6073570e1eb
//   Taken: one clear reason to install up top, with Maybe later beside the main button.
// - Qantas — https://mobbin.com/screens/18f77caf-19d5-4199-98b4-a36f34096d23
//   Taken: offline said once, plainly, without replacing what you can still use.
import { CheckIcon, CloudOffIcon, CloudUploadIcon, MonitorDownIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle
} from '@/components/ui/dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { InboxShell } from '@/designs/02-inbox/parts/inbox-shell';
import { folders, isFolder } from '@/designs/02-inbox/parts/inbox-state';
import { Controls } from '@/designs/22-template-gallery/parts/controls';
import { cn } from '@/lib/utils';
import { InstallPoints, InstallWays, useInstall, type Platform } from './parts/install';
import { useOfflineInbox, type OfflineInbox } from './parts/offline-state';
import { OfflineTable } from './parts/offline-table';
import { ReaderSheet } from './parts/reader-sheet';

type View = 'online' | 'install' | 'iphone' | 'offline';

export default function SyncStatusInTheHeader() {
	const state = useOfflineInbox();
	const { inbox } = state;
	const install = useInstall();
	const [view, setView] = useState<View>('online');
	const [installing, setInstalling] = useState<Platform | null>(null);
	const [status, setStatus] = useState(false);

	function show(next: View) {
		setView(next);
		inbox.close();
		install.reset();
		setInstalling(null);
		setStatus(false);
		// After this click, or the popover and dialog take it as a click outside and close.
		setTimeout(() => {
			setInstalling(next === 'install' ? 'button' : next === 'iphone' ? 'iphone' : null);
			setStatus(next === 'offline');
		}, 0);
		if (next === 'offline') state.goOffline(2);
		else if (!state.online) {
			state.cameBack(0);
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
					{ value: 'iphone', label: 'Install on iPhone' },
					{ value: 'offline', label: 'Offline' }
				]}
			/>
			<InboxShell
				actions={
					<div className="flex items-center gap-1">
						<SyncStatus state={state} open={status} onOpenChange={setStatus} />
						{install.installed ? null : (
							<Button variant="ghost" size="sm" onClick={() => setInstalling('button')}>
								<MonitorDownIcon />
								<span className="sr-only sm:not-sr-only">Get the app</span>
							</Button>
						)}
					</div>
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
									<span className="text-muted-foreground tabular-nums">
										{state.online ? inbox.count(f.value) : ''}
									</span>
								</TabsTrigger>
							))}
						</TabsList>
					</Tabs>
				</nav>

				<OfflineTable
					state={state}
					rows={inbox.visible}
					hideUnsaved
					empty={
						state.online
							? 'Nothing here.'
							: 'None of these are on this device. They come back with the connection.'
					}
					footer={
						state.online ? null : (
							<p className="px-4 py-3 text-center text-sm text-muted-foreground">
								Offline, you see the promotions you’ve opened on this device. The rest come back
								with the connection.
							</p>
						)
					}
				/>
				<ReaderSheet state={state} />
			</InboxShell>

			<Dialog open={installing !== null} onOpenChange={(open) => !open && setInstalling(null)}>
				<DialogContent className="sm:max-w-md">
					<DialogHeader>
						<DialogTitle>Get the Unicorn Email app</DialogTitle>
						<DialogDescription>
							It’s this inbox, installed from your browser. Nothing to download from a store.
						</DialogDescription>
					</DialogHeader>
					<InstallPoints />
					{installing ? (
						<InstallWays
							key={installing}
							platform={installing}
							installed={install.installed}
							onInstall={install.install}
						/>
					) : null}
					<DialogFooter>
						<DialogClose render={<Button variant="ghost" />}>Maybe later</DialogClose>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</>
	);
}

function SyncStatus({
	state,
	open,
	onOpenChange
}: {
	state: OfflineInbox;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const waiting = state.waiting.length;
	const kept = state.inbox.items.filter((d) => state.isSaved(d.id)).length;
	return (
		<Popover open={open} onOpenChange={onOpenChange}>
			<PopoverTrigger
				render={
					<Button
						variant="ghost"
						size="sm"
						className={cn(!state.online && 'text-amber-800 dark:text-amber-300')}
					/>
				}
			>
				{state.online ? <CheckIcon /> : <CloudOffIcon />}
				{state.online ? 'Up to date' : waiting ? `Offline · ${waiting} waiting` : 'Offline'}
			</PopoverTrigger>
			<PopoverContent align="end" className="w-80 p-0">
				<h2 className="border-b px-4 py-3 font-medium">Sync</h2>
				<dl className="grid divide-y text-sm">
					<Row term="Connection">
						{state.online ? 'Online' : 'Offline. Reading from this device.'}
					</Row>
					<Row term="On this device">
						{kept} promotions you’ve opened, {state.size} MB
					</Row>
					<Row term="Waiting to sync">
						{waiting ? (
							<ul className="grid gap-1">
								{state.waiting.map((w) => (
									<li key={`${w.id}-${w.what}`} className="flex gap-1.5">
										<CloudUploadIcon
											className="mt-0.5 size-3.5 shrink-0 text-muted-foreground"
											aria-hidden="true"
										/>
										<span className="min-w-0">
											{w.what} <span className="text-muted-foreground">{w.title}</span>
										</span>
									</li>
								))}
							</ul>
						) : (
							'Nothing'
						)}
					</Row>
					<Row term="Last synced">{state.online ? 'Just now' : 'Today at 9:41'}</Row>
				</dl>
			</PopoverContent>
		</Popover>
	);
}

function Row({ term, children }: { term: string; children: React.ReactNode }) {
	return (
		<div className="grid gap-0.5 px-4 py-2.5">
			<dt className="text-xs text-muted-foreground">{term}</dt>
			<dd>{children}</dd>
		</div>
	);
}
