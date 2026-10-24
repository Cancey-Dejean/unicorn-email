'use client';

// 05 Empty, loading and error states · Option 3: Stay in place
//
// Mobbin references (researched through the Mobbin MCP):
// - Pin — https://mobbin.com/screens/98cd8c88-3c85-4adc-9135-decb672479c9
//   Taken: the message sits top left where the content would start, title then explanation then
//   one action, instead of floating in the centre.
// - Front — https://mobbin.com/screens/3d94bfd1-8132-4d90-94dc-7b3b05be77bb
//   Taken: the surrounding structure (tabs, columns) stays visible while a pane is empty.
// - Typeform — https://mobbin.com/screens/5794c9e8-ca65-40a4-b2d3-8ed618245921
//   Taken: errors are left-aligned with Retry and a second way forward side by side.
import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow
} from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { InboxShell } from '@/designs/02-inbox/parts/inbox-shell';
import { ReaderChrome } from './parts/reader-chrome';
import { ReaderSkeleton } from './parts/reader-skeleton';
import { SkeletonTable } from './parts/skeleton-table';
import { StatePicker } from './parts/state-picker';
import type { InboxStateInfo } from './parts/states';
import { useStateKey } from './parts/use-state-key';

// Errors are a banner at the top of the area; what was there stays underneath, dimmed.
function Banner({ current }: { current: InboxStateInfo }) {
	const Icon = current.icon;
	return (
		<Alert variant="destructive" className="rounded-none border-x-0 border-t-0">
			{Icon ? <Icon /> : null}
			<AlertTitle>{current.title}</AlertTitle>
			<AlertDescription>{current.description}</AlertDescription>
			<AlertAction className="flex gap-2">
				{current.secondary ? (
					<Button variant="ghost" size="sm">
						{current.secondary}
					</Button>
				) : null}
				<Button variant="outline" size="sm">
					{current.action}
				</Button>
			</AlertAction>
		</Alert>
	);
}

export default function StayInPlace() {
	const { key, setKey, current } = useStateKey();
	const picker = <StatePicker value={key} onChange={setKey} />;
	const folder = current.key === 'folder-empty' ? 'favorites' : 'inbox';

	if (current.area === 'reader') {
		return (
			<ReaderChrome loading={current.kind === 'loading'} controls={picker}>
				{current.kind === 'error' ? <Banner current={current} /> : null}
				<div className={cn(current.kind === 'error' && 'opacity-40')}>
					<ReaderSkeleton />
				</div>
			</ReaderChrome>
		);
	}

	return (
		<InboxShell actions={picker}>
			{/* Folder tabs and column headings never go away. */}
			<div className="flex h-12 shrink-0 items-center border-b px-4">
				<Tabs value={folder}>
					<TabsList aria-label="Folders">
						<TabsTrigger value="inbox">Inbox</TabsTrigger>
						<TabsTrigger value="unread">Unread</TabsTrigger>
						<TabsTrigger value="favorites">Favorites</TabsTrigger>
						<TabsTrigger value="archive">Archive</TabsTrigger>
					</TabsList>
				</Tabs>
			</div>

			<div className="min-h-0 flex-1 overflow-y-auto">
				{current.kind === 'error' ? (
					<>
						<Banner current={current} />
						<div className="opacity-40">
							<SkeletonTable rows={5} />
						</div>
					</>
				) : current.kind === 'loading' ? (
					<SkeletonTable />
				) : (
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead className="w-10 ps-4" />
								<TableHead className="hidden w-56 md:table-cell">Publisher</TableHead>
								<TableHead>Promotion</TableHead>
								<TableHead className="hidden w-28 pe-4 text-end md:table-cell">Received</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							<TableRow className="hover:bg-transparent">
								<TableCell colSpan={4} className="p-6 whitespace-normal md:ps-14">
									<h2 className="text-base font-medium">{current.title}</h2>
									<p className="mt-1 max-w-md text-muted-foreground">{current.description}</p>
									<Button variant="outline" size="sm" className="mt-4">
										{current.action}
									</Button>
								</TableCell>
							</TableRow>
						</TableBody>
					</Table>
				)}
			</div>
		</InboxShell>
	);
}
