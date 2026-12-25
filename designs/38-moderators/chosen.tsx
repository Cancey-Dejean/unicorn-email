'use client';

// 38 Moderators · Chosen: option 1, with tabs and a search
//
// Option 1's list with the open report beside it. All, Open and Closed are tabs over the list, and
// it starts on Open. Closed holds what the brand answered and what went to Unicorn Email; a badge
// says which. On All brands it holds what has been decided. Users gets a search by name or email.
//
// Mobbin references (researched through the Mobbin MCP):
// - Gorgias — https://mobbin.com/screens/3dc49cfa-55d8-4bc7-9d95-b19b93451711
//   Taken: a narrow list beside the open ticket, whose history says when it was closed and reopened.
// - Plain — https://mobbin.com/screens/e033237e-d023-4678-9e56-be551b39dc08
//   Taken: each row says what it is, how it stands and how old it is, without opening it.
// - Aboard — https://mobbin.com/screens/869bdacb-44bf-40a7-9437-3fc11985bf50
//   Taken: a report from someone who isn't named, with its answer box right under it.
import { ArrowLeftIcon, ExternalLinkIcon, PencilIcon, SearchIcon } from 'lucide-react';
import { useState } from 'react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PublisherAvatar } from '@/designs/04-search-subscriptions/parts/publisher-avatar';
import { ItemActions } from '@/designs/15-moderation/parts/item-actions';
import { KindBadge } from '@/designs/15-moderation/parts/kind-badge';
import { RejectDialog } from '@/designs/15-moderation/parts/reject-dialog';
import { initials } from '@/designs/21-publisher-teams/parts/team';
import { Controls } from '@/designs/23-notifications/parts/controls';
import { cn } from '@/lib/utils';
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
	type ReportCase,
	type SiteItem,
	type SiteQueue,
	type View
} from './parts/cases';
import { ModeratorShell, ScopeTabs, type Scope } from './parts/moderator-shell';
import { moderatorCan, people, useModerators } from './parts/people';
import { TeamPage } from './parts/team-page';

type Show = 'all' | 'open' | 'closed';
const nothing: Record<Show, string> = {
	all: 'No reports yet.',
	open: 'Nothing waiting.',
	closed: 'Nothing closed yet.'
};

export default function InboxWithTabs() {
	const [view, setView] = useState<View>('brand');
	return (
		<>
			<Controls value={view} onChange={setView} views={views} />
			{view === 'team' ? (
				<TeamPage />
			) : view === 'users' ? (
				<UsersPage />
			) : (
				<ModeratorInbox key={view} both={view === 'both'} />
			)}
		</>
	);
}

function ModeratorInbox({ both }: { both: boolean }) {
	const cases = useCases();
	const queue = useSiteQueue();
	const [scope, setScope] = useState<Scope>(both ? 'site' : 'brand');
	const [show, setShow] = useState<Show>('open');
	const [chosen, setChosen] = useState<string | null>(null);
	const [reading, setReading] = useState(false);
	const shownCases = cases.cases.filter(
		(c) => show === 'all' || (c.status === 'open') === (show === 'open')
	);
	const decision = (id: string) => queue.decided.find((d) => d.id === id);
	const shownItems = queue.all.filter(
		(i) => show === 'all' || (decision(i.id) === undefined) === (show === 'open')
	);
	// A report stays open beside the list after it's closed, so its answer can be read back.
	const item = cases.cases.find((c) => c.id === chosen) ?? shownCases[0];
	const siteItem = queue.all.find((i) => i.id === chosen) ?? shownItems[0];
	const waiting = scope === 'brand' ? cases.open.length : queue.open.length;
	const choose = (id: string) => {
		setChosen(id);
		setReading(true);
	};

	return (
		<ModeratorShell
			dot={cases.open.length > 0}
			actions={
				both ? (
					<ScopeTabs
						scope={scope}
						onScope={(next) => {
							setScope(next);
							setChosen(null);
							setReading(false);
						}}
						brand={cases.open.length}
						site={queue.open.length}
					/>
				) : null
			}
		>
			<div className="flex min-h-0 flex-1">
				<nav
					aria-label="Reports"
					className={cn(
						'w-full shrink-0 overflow-y-auto p-2 md:w-80 md:border-e',
						reading && 'max-md:hidden'
					)}
				>
					<Tabs
						value={show}
						onValueChange={(value) => {
							setShow(value as Show);
							setChosen(null);
						}}
						className="mb-2"
					>
						<TabsList aria-label="Show" className="w-full">
							<TabsTrigger value="all">All</TabsTrigger>
							<TabsTrigger value="open">
								Open <span className="text-muted-foreground tabular-nums">{waiting}</span>
							</TabsTrigger>
							<TabsTrigger value="closed">Closed</TabsTrigger>
						</TabsList>
					</Tabs>
					{(scope === 'brand' ? shownCases : shownItems).length === 0 ? (
						<p className="p-2 text-sm text-muted-foreground">{nothing[show]}</p>
					) : null}
					{scope === 'brand' ? (
						<ul className="grid grid-cols-1 gap-1">
							{shownCases.map((c) => (
								<CaseRow key={c.id} item={c} current={c.id === item?.id} onChoose={choose} />
							))}
						</ul>
					) : (
						<ul className="grid grid-cols-1 gap-1">
							{shownItems.map((i) => (
								<li key={i.id}>
									<Row current={i.id === siteItem?.id} onClick={() => choose(i.id)}>
										<span className="flex items-center justify-between gap-2">
											<span className="truncate text-xs text-muted-foreground">
												{i.promotion.publisher.name}
											</span>
											<span className="shrink-0 text-xs text-muted-foreground">{i.when}</span>
										</span>
										<span className="truncate text-sm font-medium">{i.promotion.title}</span>
										<span className="flex flex-wrap gap-1.5">
											<KindBadge kind={i.kind} />
											{decision(i.id) ? (
												<Badge variant="secondary">
													{decision(i.id)?.approved ? 'Kept' : 'Taken down'}
												</Badge>
											) : i.fromBrand ? (
												<Badge variant="secondary">From the brand</Badge>
											) : null}
										</span>
									</Row>
								</li>
							))}
						</ul>
					)}
				</nav>
				<section
					aria-label="Report"
					className={cn('min-w-0 flex-1 overflow-y-auto', !reading && 'max-md:hidden')}
				>
					<div className="mx-auto grid max-w-2xl grid-cols-1 gap-6 p-4 pb-32 md:p-8 md:pb-32">
						<Button
							variant="ghost"
							size="sm"
							className="justify-self-start md:hidden"
							onClick={() => setReading(false)}
						>
							<ArrowLeftIcon className="rtl:rotate-180" />
							Reports
						</Button>
						{scope === 'brand' ? (
							item ? (
								<CaseDetail key={item.id} item={item} state={cases} />
							) : (
								<AllClear>When readers report one of your promotions, it shows up here.</AllClear>
							)
						) : siteItem ? (
							<SiteDetail key={siteItem.id} item={siteItem} queue={queue} />
						) : (
							<AllClear>Reports from readers of every brand show up here.</AllClear>
						)}
					</div>
				</section>
			</div>
			<RejectDialog queue={queue} />
		</ModeratorShell>
	);
}

function Row({
	current,
	onClick,
	children
}: {
	current: boolean;
	onClick: () => void;
	children: React.ReactNode;
}) {
	return (
		<button
			type="button"
			aria-current={current ? 'true' : undefined}
			onClick={onClick}
			className="grid w-full grid-cols-1 gap-1 rounded-md p-2 text-start outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 md:aria-[current=true]:bg-accent"
		>
			{children}
		</button>
	);
}

function CaseRow({
	item,
	current,
	onChoose
}: {
	item: ReportCase;
	current: boolean;
	onChoose: (id: string) => void;
}) {
	return (
		<li>
			<Row current={current} onClick={() => onChoose(item.id)}>
				<span className="flex items-center justify-between gap-2">
					<span className="truncate text-sm font-medium">{item.promotion.title}</span>
					<span className="shrink-0 text-xs text-muted-foreground">{item.latest}</span>
				</span>
				<span className="truncate text-xs text-muted-foreground">{reasonLine(item)}</span>
				<CaseBadge item={item} />
			</Row>
		</li>
	);
}

function CaseDetail({ item, state }: { item: ReportCase; state: CasesState }) {
	return (
		<>
			<header className="grid gap-3">
				<CaseBadge item={item} />
				<div>
					<h2 className="text-lg font-semibold">{item.promotion.title}</h2>
					<p className="text-sm text-muted-foreground">
						{plural(reportCount(item), 'report')} from readers
					</p>
				</div>
				<div className="flex flex-wrap gap-2">
					<Button size="sm" variant="outline">
						<ExternalLinkIcon />
						See the promotion
					</Button>
					{item.status === 'open' ? (
						<Button size="sm" variant="outline">
							<PencilIcon />
							Fix it in the editor
						</Button>
					) : null}
				</div>
			</header>
			<CaseReasons item={item} />
			<CaseHistory item={item} />
			{item.status === 'open' ? (
				<div className="border-t pt-6">
					<CaseForm item={item} state={state} />
				</div>
			) : null}
		</>
	);
}

function SiteDetail({ item, queue }: { item: SiteItem; queue: SiteQueue }) {
	return (
		<>
			<header className="grid gap-3">
				<KindBadge kind={item.kind} />
				<div className="flex items-center gap-3">
					<PublisherAvatar publisher={item.promotion.publisher} className="size-10" />
					<div className="min-w-0">
						<h2 className="text-lg leading-snug font-semibold">{item.promotion.title}</h2>
						<p className="text-sm text-muted-foreground">
							{item.promotion.publisher.name} · {item.when}
						</p>
					</div>
				</div>
				<Button size="sm" variant="outline" className="justify-self-start">
					<ExternalLinkIcon />
					See the promotion
				</Button>
			</header>
			<SiteReasons item={item} />
			{queue.decided.some((d) => d.id === item.id) ? null : (
				<div className="border-t pt-6">
					<ItemActions queue={queue} item={item} size="default" />
				</div>
			)}
		</>
	);
}

/** The Users page (17) with one switch on a person's page. */
function UsersPage() {
	const moderators = useModerators();
	const [chosen, setChosen] = useState('u3');
	const [reading, setReading] = useState(false);
	const [search, setSearch] = useState('');
	const words = search.trim().toLowerCase();
	const found = people.filter((p) => `${p.name} ${p.email}`.toLowerCase().includes(words));
	const person = found.find((p) => p.id === chosen) ?? found[0] ?? people[0]!;
	const on = moderators.isModerator(person.id);
	return (
		<ModeratorShell title="Users" active="Users" admin>
			<div className="flex min-h-0 flex-1">
				<nav
					aria-label="Users"
					className={cn('w-full shrink-0 p-2 md:w-72 md:border-e', reading && 'max-md:hidden')}
				>
					<div className="relative mb-2">
						<SearchIcon className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
						<Input
							type="search"
							className="ps-8"
							placeholder="Name or email"
							aria-label="Search users"
							value={search}
							onChange={(event) => setSearch(event.target.value)}
						/>
					</div>
					{found.length ? null : (
						<p className="p-2 text-sm text-muted-foreground">No one matches “{search.trim()}”.</p>
					)}
					<ul className="grid grid-cols-1 gap-1">
						{found.map((p) => (
							<li key={p.id}>
								<Row
									current={p.id === person.id}
									onClick={() => {
										setChosen(p.id);
										setReading(true);
									}}
								>
									<span className="flex items-center justify-between gap-2 text-sm font-medium">
										{p.name}
										{moderators.isModerator(p.id) ? (
											<Badge variant="secondary">Site Moderator</Badge>
										) : null}
									</span>
									<span className="truncate text-xs text-muted-foreground">{p.email}</span>
								</Row>
							</li>
						))}
					</ul>
				</nav>
				<section
					aria-label="User"
					className={cn('min-w-0 flex-1 overflow-y-auto', !reading && 'max-md:hidden')}
				>
					<div className="mx-auto grid max-w-2xl grid-cols-1 gap-6 p-4 pb-32 md:p-8">
						<Button
							variant="ghost"
							size="sm"
							className="justify-self-start md:hidden"
							onClick={() => setReading(false)}
						>
							<ArrowLeftIcon className="rtl:rotate-180" />
							Users
						</Button>
						<div className="flex items-center gap-3">
							<Avatar className="size-11">
								<AvatarFallback>{initials(person.name)}</AvatarFallback>
							</Avatar>
							<div className="min-w-0">
								<h2 className="font-semibold">{person.name}</h2>
								<p className="truncate text-sm text-muted-foreground">
									{person.email} · joined {person.joined}
								</p>
							</div>
						</div>
						<div className="flex items-start justify-between gap-4 rounded-lg border p-4">
							<div className="grid gap-1 text-sm">
								<label htmlFor="site-moderator" className="font-medium">
									Site Moderator
								</label>
								<p id="site-moderator-can" className="text-muted-foreground">
									{moderatorCan}
								</p>
								{on && person.brand ? (
									<p className="text-muted-foreground">
										On {person.brand}’s team, so never sees items about {person.brand}.
									</p>
								) : null}
							</div>
							<Switch
								id="site-moderator"
								aria-describedby="site-moderator-can"
								checked={on}
								onCheckedChange={(next) => moderators.set(person.id, next)}
							/>
						</div>
					</div>
				</section>
			</div>
		</ModeratorShell>
	);
}
