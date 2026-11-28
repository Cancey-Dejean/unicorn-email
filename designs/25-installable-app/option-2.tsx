'use client';

// 25 Installable app · Option 2: An On this device folder
//
// What's kept offline gets a place of its own: a fifth tab, On this device, listing every
// promotion you've opened, how much room they take, and Remove all. Install is offered once, as a
// card above the list that says what you get, until you install or say Not now. Offline, the
// inbox opens on this device's promotions and the other folders wait for the connection;
// changes made there show Waiting to sync on their row.
//
// Mobbin references (researched through the Mobbin MCP):
// - Singapore Airlines — https://mobbin.com/screens/e62c023c-202c-4d8c-a56a-d0c51398ca65
//   Taken: Downloaded as a tab beside All, with how much is stored and Delete all on one line.
// - Headspace — https://mobbin.com/screens/43d841d6-90be-4f12-8082-874271af24ea
//   Taken: "Available offline" as its own list, cleared with one button.
// - Notion — https://mobbin.com/screens/09c6a582-6d39-42ff-a9ed-b1a7ee39cc8e
//   Taken: the app offered once, with what it adds as a short list, and a way to skip.
// - Docusign — https://mobbin.com/screens/42948b73-a83c-40c0-819c-6f96133201dc
//   Taken: "Sync pending" on the row itself, so you see which change is waiting.
import { CloudOffIcon, HardDriveIcon, XIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { InboxShell } from '@/designs/02-inbox/parts/inbox-shell';
import { folders, isFolder, type Folder } from '@/designs/02-inbox/parts/inbox-state';
import { Controls } from '@/designs/22-template-gallery/parts/controls';
import { InstallPoints, InstallWays, useInstall } from './parts/install';
import { useOfflineInbox } from './parts/offline-state';
import { OfflineTable } from './parts/offline-table';
import { ReaderSheet } from './parts/reader-sheet';

type View = 'online' | 'install' | 'device' | 'offline';
type Tab = Folder | 'device';

export default function OnThisDeviceFolder() {
	const state = useOfflineInbox();
	const { inbox } = state;
	const install = useInstall();
	const [view, setView] = useState<View>('install');
	const [offered, setOffered] = useState(true);
	const [tab, setTab] = useState<Tab>('inbox');

	function show(next: View) {
		setView(next);
		inbox.close();
		setOffered(next === 'install');
		install.reset();
		if (next === 'offline') {
			state.goOffline(2);
			setTab('device');
		} else {
			if (!state.online) state.cameBack(0);
			state.dismissSynced();
			setTab(next === 'device' ? 'device' : 'inbox');
			inbox.setFolder('inbox');
		}
	}

	const kept = inbox.items.filter((d) => state.isSaved(d.id));
	const rows = tab === 'device' ? kept : inbox.visible;

	return (
		<>
			<Controls
				value={view}
				onChange={show}
				views={[
					{ value: 'install', label: 'Install card' },
					{ value: 'online', label: 'Online' },
					{ value: 'device', label: 'On this device' },
					{ value: 'offline', label: 'Offline' }
				]}
			/>
			<InboxShell>
				<nav aria-label="Folders" className="flex h-12 shrink-0 items-center gap-3 border-b px-4">
					<Tabs
						value={tab}
						onValueChange={(value) => {
							if (value === 'device') setTab(value);
							else if (isFolder(value)) {
								setTab(value);
								inbox.setFolder(value);
							}
						}}
					>
						<TabsList>
							{folders.map((f) => (
								<TabsTrigger key={f.value} value={f.value} disabled={!state.online}>
									{f.label}{' '}
									<span className="text-muted-foreground tabular-nums">{inbox.count(f.value)}</span>
								</TabsTrigger>
							))}
							<TabsTrigger value="device">
								<HardDriveIcon aria-hidden="true" />
								On this device{' '}
								<span className="text-muted-foreground tabular-nums">{kept.length}</span>
							</TabsTrigger>
						</TabsList>
					</Tabs>
					{!state.online ? (
						<span className="ms-auto hidden items-center gap-1.5 text-sm text-muted-foreground sm:inline-flex">
							<CloudOffIcon className="size-4" aria-hidden="true" />
							Offline. Other folders open when you’re back.
						</span>
					) : null}
				</nav>

				{offered && !install.installed ? (
					<section
						aria-labelledby="install-title"
						className="relative m-4 mb-0 grid gap-4 rounded-xl border bg-card p-4 pe-12 md:grid-cols-2"
					>
						<div className="grid content-start gap-3">
							<div className="grid gap-1">
								<h2 id="install-title" className="font-medium">
									Read Unicorn Email like an app
								</h2>
								<p className="text-sm text-muted-foreground">Install it once. It’s free.</p>
							</div>
							<InstallPoints />
						</div>
						<div className="grid content-start gap-3">
							<InstallWays
								platform="button"
								installed={install.installed}
								onInstall={install.install}
							/>
							<Button
								variant="ghost"
								size="sm"
								className="justify-self-start"
								onClick={() => setOffered(false)}
							>
								Not now
							</Button>
						</div>
						<Button
							variant="ghost"
							size="icon-sm"
							className="absolute end-3 top-3"
							aria-label="Dismiss"
							onClick={() => setOffered(false)}
						>
							<XIcon />
						</Button>
					</section>
				) : null}

				{tab === 'device' ? (
					<div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 border-b px-4 py-2.5 text-sm">
						<p className="flex-1 text-muted-foreground">
							{kept.length
								? `${kept.length} promotions you’ve opened, ${state.size} MB on this device. They stay readable offline.`
								: 'Promotions you open are kept here, so you can read them offline.'}
						</p>
						{kept.length ? (
							<Button variant="outline" size="sm" onClick={() => state.removeAll()}>
								Remove all
							</Button>
						) : null}
					</div>
				) : null}

				<OfflineTable
					state={state}
					rows={rows}
					markSaved={tab !== 'device'}
					empty={
						tab === 'device'
							? 'Nothing on this device yet. Open a promotion and it’s kept here.'
							: 'Nothing here.'
					}
				/>
				<ReaderSheet state={state} />
			</InboxShell>
		</>
	);
}
