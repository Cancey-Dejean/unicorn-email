'use client';

// 38 Moderators · Option 3: A table by deadline
//
// Every report as a row, the one that runs out soonest first, with tabs for what's open, closed and
// with Unicorn Email. A row opens in a sheet over the table. The best overview, and the easiest to
// check what a teammate did, but the promotion itself is one more click away. On phones a row keeps
// its title, reasons and time left. Users becomes a table with a Role column.
//
// Mobbin references (researched through the Mobbin MCP):
// - Slite — https://mobbin.com/screens/0770c989-07b5-49e9-9e8d-a5fd038dc496
//   Taken: reported and solved as tabs over one table, and a second switch for whose they are.
// - Circle — https://mobbin.com/screens/d695963e-5465-44f1-8a86-171fd1f7c121
//   Taken: a Moderation page with its counts on the tabs and the number of reports as a column.
// - Linear — https://mobbin.com/screens/212fda35-366e-4dc0-a1d1-3b679659d6ab
//   Taken: calm one-line rows with the due date at the end, and the details beside the list.
import { ChevronDownIcon, ExternalLinkIcon, PencilIcon } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle
} from '@/components/ui/sheet';
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow
} from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ItemActions } from '@/designs/15-moderation/parts/item-actions';
import { KindBadge } from '@/designs/15-moderation/parts/kind-badge';
import { RejectDialog } from '@/designs/15-moderation/parts/reject-dialog';
import { Controls } from '@/designs/23-notifications/parts/controls';
import {
	AllClear,
	CaseBadge,
	CaseForm,
	CaseHistory,
	CaseReasons,
	reasonLine,
	SiteReasons
} from './parts/case-parts';
import {
	plural,
	reportCount,
	useCases,
	useSiteQueue,
	views,
	type CasesState,
	type CaseStatus,
	type SiteQueue,
	type View
} from './parts/cases';
import { ModeratorShell, ScopeTabs, type Scope } from './parts/moderator-shell';
import { moderatorCan, people, useModerators } from './parts/people';
import { TeamPage } from './parts/team-page';

export default function TableByDeadline() {
	const [view, setView] = useState<View>('brand');
	return (
		<>
			<Controls value={view} onChange={setView} views={views} />
			{view === 'team' ? (
				<TeamPage />
			) : view === 'users' ? (
				<UsersPage />
			) : (
				<Reports key={view} both={view === 'both'} />
			)}
		</>
	);
}

function Reports({ both }: { both: boolean }) {
	const cases = useCases();
	const queue = useSiteQueue();
	const [scope, setScope] = useState<Scope>(both ? 'site' : 'brand');
	return (
		<ModeratorShell
			dot={cases.open.length > 0}
			actions={
				both ? (
					<ScopeTabs
						scope={scope}
						onScope={setScope}
						brand={cases.open.length}
						site={queue.open.length}
					/>
				) : null
			}
		>
			{scope === 'brand' ? <CaseTable state={cases} /> : <SiteTable queue={queue} />}
			<RejectDialog queue={queue} />
		</ModeratorShell>
	);
}

const statusTabs: { value: CaseStatus; label: string; none: string }[] = [
	{
		value: 'open',
		label: 'Open',
		none: 'When readers report one of your promotions, it shows up here.'
	},
	{ value: 'closed', label: 'Closed', none: 'Cases your team has answered show up here.' },
	{
		value: 'escalated',
		label: 'With Unicorn Email',
		none: 'Cases you send on, or that run out of time, show up here.'
	}
];

function CaseTable({ state }: { state: CasesState }) {
	const [status, setStatus] = useState<CaseStatus>('open');
	const [openId, setOpenId] = useState<string | null>(null);
	const rows = state.cases
		.filter((item) => item.status === status)
		.toSorted((a, b) => a.daysLeft - b.daysLeft);
	const item = state.cases.find((c) => c.id === openId);
	return (
		<>
			<div className="overflow-x-auto border-b px-4 pt-2 pb-1 lg:px-6">
				<Tabs value={status} onValueChange={(value) => setStatus(value as CaseStatus)}>
					<TabsList variant="line" aria-label="Cases">
						{statusTabs.map(({ value, label }) => (
							<TabsTrigger key={value} value={value}>
								{label}{' '}
								<span className="text-muted-foreground tabular-nums">
									{state.cases.filter((c) => c.status === value).length}
								</span>
							</TabsTrigger>
						))}
					</TabsList>
				</Tabs>
			</div>
			{rows.length ? (
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead className="ps-4 lg:ps-6">Promotion</TableHead>
							<TableHead className="max-md:hidden">What readers said</TableHead>
							<TableHead className="text-end max-md:hidden">Reports</TableHead>
							<TableHead className="max-lg:hidden">Latest</TableHead>
							<TableHead className="pe-4 text-end lg:pe-6">
								{status === 'open' ? 'Time left' : 'Status'}
							</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{rows.map((row) => (
							<TableRow key={row.id}>
								<TableCell className="ps-4 whitespace-normal lg:ps-6">
									<OpenRow onClick={() => setOpenId(row.id)}>{row.promotion.title}</OpenRow>
									<span className="mt-1 block text-xs text-muted-foreground md:hidden">
										{reasonLine(row)}
									</span>
								</TableCell>
								<TableCell className="whitespace-normal text-muted-foreground max-md:hidden">
									{row.reasons.map(({ reason }) => reason).join(', ')}
								</TableCell>
								<TableCell className="text-end tabular-nums max-md:hidden">
									{reportCount(row)}
								</TableCell>
								<TableCell className="text-muted-foreground max-lg:hidden">{row.latest}</TableCell>
								<TableCell className="pe-4 text-end lg:pe-6">
									<CaseBadge item={row} />
								</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			) : (
				<AllClear>{statusTabs.find((tab) => tab.value === status)!.none}</AllClear>
			)}
			<Sheet open={item !== undefined} onOpenChange={(open) => !open && setOpenId(null)}>
				<SheetContent className="w-full overflow-y-auto sm:max-w-md">
					{item ? (
						<>
							<SheetHeader>
								<SheetTitle className="pe-8">{item.promotion.title}</SheetTitle>
								<SheetDescription>
									{plural(reportCount(item), 'report')} from readers
								</SheetDescription>
							</SheetHeader>
							<div className="grid gap-6 px-4 pb-8">
								<div className="flex flex-wrap items-center gap-2">
									<Button size="sm" variant="outline">
										<ExternalLinkIcon />
										See the promotion
									</Button>
									{item.status === 'open' ? (
										<Button size="sm" variant="outline">
											<PencilIcon />
											Fix it in the editor
										</Button>
									) : (
										<CaseBadge item={item} />
									)}
								</div>
								<CaseReasons item={item} />
								{item.status === 'open' ? (
									<CaseForm key={item.id} item={item} state={state} />
								) : null}
								<CaseHistory item={item} />
							</div>
						</>
					) : null}
				</SheetContent>
			</Sheet>
		</>
	);
}

/** The title is the button that opens the row. */
function OpenRow({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
	return (
		<button
			type="button"
			onClick={onClick}
			className="rounded-sm text-start font-medium outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
		>
			{children}
		</button>
	);
}

function SiteTable({ queue }: { queue: SiteQueue }) {
	const [openId, setOpenId] = useState<string | null>(null);
	const item = queue.open.find((i) => i.id === openId);
	if (!queue.open.length) {
		return <AllClear>Reports from readers of every brand show up here.</AllClear>;
	}
	return (
		<>
			<Table>
				<TableHeader>
					<TableRow>
						<TableHead className="ps-4 lg:ps-6">Promotion</TableHead>
						<TableHead className="max-md:hidden">Why it’s here</TableHead>
						<TableHead className="max-lg:hidden">Since</TableHead>
						<TableHead className="pe-4 text-end lg:pe-6">Kind</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{queue.open.map((row) => (
						<TableRow key={row.id}>
							<TableCell className="ps-4 whitespace-normal lg:ps-6">
								<OpenRow onClick={() => setOpenId(row.id)}>{row.promotion.title}</OpenRow>
								<span className="block text-xs text-muted-foreground">
									{row.promotion.publisher.name}
								</span>
							</TableCell>
							<TableCell className="whitespace-normal text-muted-foreground max-md:hidden">
								{row.why[0]}
								{row.fromBrand ? <span className="block text-xs">{row.fromBrand.why}</span> : null}
							</TableCell>
							<TableCell className="text-muted-foreground max-lg:hidden">{row.when}</TableCell>
							<TableCell className="pe-4 lg:pe-6">
								<span className="flex justify-end">
									<KindBadge kind={row.kind} />
								</span>
							</TableCell>
						</TableRow>
					))}
				</TableBody>
			</Table>
			<Sheet open={item !== undefined} onOpenChange={(open) => !open && setOpenId(null)}>
				<SheetContent className="w-full overflow-y-auto sm:max-w-md">
					{item ? (
						<>
							<SheetHeader>
								<SheetTitle className="pe-8">{item.promotion.title}</SheetTitle>
								<SheetDescription>
									{item.promotion.publisher.name} · {item.when}
								</SheetDescription>
							</SheetHeader>
							<div className="grid gap-6 px-4 pb-8">
								<div className="flex flex-wrap items-center gap-2">
									<Button size="sm" variant="outline">
										<ExternalLinkIcon />
										See the promotion
									</Button>
									<KindBadge kind={item.kind} />
								</div>
								<SiteReasons item={item} />
								<ItemActions queue={queue} item={item} size="default" />
							</div>
						</>
					) : null}
				</SheetContent>
			</Sheet>
		</>
	);
}

/** Everyone in one table, with their role as a menu. */
function UsersPage() {
	const moderators = useModerators();
	return (
		<ModeratorShell title="Users" active="Users" admin>
			<Table>
				<TableHeader>
					<TableRow>
						<TableHead className="ps-4 lg:ps-6">Name</TableHead>
						<TableHead className="max-md:hidden">Brand</TableHead>
						<TableHead className="max-lg:hidden">Joined</TableHead>
						<TableHead className="pe-4 text-end lg:pe-6">Role</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{people.map((p) => {
						const on = moderators.isModerator(p.id);
						return (
							<TableRow key={p.id}>
								<TableCell className="ps-4 whitespace-normal lg:ps-6">
									<span className="block font-medium">{p.name}</span>
									<span className="block text-xs wrap-anywhere text-muted-foreground">
										{p.email}
									</span>
								</TableCell>
								<TableCell className="max-md:hidden">
									{p.brand ? <Badge variant="outline">{p.brand}</Badge> : null}
								</TableCell>
								<TableCell className="text-muted-foreground max-lg:hidden">{p.joined}</TableCell>
								<TableCell className="pe-4 text-end lg:pe-6">
									<DropdownMenu>
										<DropdownMenuTrigger
											render={
												<Button
													size="sm"
													variant="outline"
													aria-label={`${on ? 'Site Moderator' : 'Reader'}, ${p.name}’s role`}
												/>
											}
										>
											{on ? 'Site Moderator' : 'Reader'}
											<ChevronDownIcon />
										</DropdownMenuTrigger>
										<DropdownMenuContent align="end" className="w-80">
											<DropdownMenuRadioGroup
												value={on ? 'moderator' : 'none'}
												onValueChange={(value) => moderators.set(p.id, value === 'moderator')}
											>
												<DropdownMenuRadioItem value="none">Reader</DropdownMenuRadioItem>
												<DropdownMenuRadioItem value="moderator" className="items-start">
													<span className="grid gap-0.5">
														<span className="font-medium">Site Moderator</span>
														<span className="text-xs text-muted-foreground">{moderatorCan}</span>
													</span>
												</DropdownMenuRadioItem>
											</DropdownMenuRadioGroup>
										</DropdownMenuContent>
									</DropdownMenu>
								</TableCell>
							</TableRow>
						);
					})}
				</TableBody>
			</Table>
		</ModeratorShell>
	);
}
