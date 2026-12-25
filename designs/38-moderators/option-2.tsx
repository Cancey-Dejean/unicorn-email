'use client';

// 38 Moderators · Option 2: One at a time
//
// Today's Moderation page, for brands too. The reported promotion fills the page as readers got it,
// and a panel beside it says what was reported and holds the answer. Settling one moves on to the
// next. The least to learn for a site moderator and the quickest through a pile, but it never shows
// everything at once. On phones the panel sits above the promotion. Users starts with the list of
// Site Moderators and a box to add one.
//
// Mobbin references (researched through the Mobbin MCP):
// - Reddit — https://mobbin.com/screens/c20fd251-fbfe-471b-b3a4-c0175cf1ada4
//   Taken: the reason readers gave shown on the reported thing itself, with the decisions under it.
// - Pinterest — https://mobbin.com/screens/9b93318e-7497-4ada-bf8d-05e876d34b32
//   Taken: what it's about stays in view while you deal with what people said.
// - Buffer — https://mobbin.com/screens/af871c1d-00d1-4c74-a4a4-87ae2e9455c8
//   Taken: what's wrong as a band across the top of the post itself, with the way to fix it.
import { ChevronLeftIcon, ChevronRightIcon, PencilIcon, UndoIcon } from 'lucide-react';
import { useState } from 'react';
import { PromotionFrame } from '@/components/promotion-frame';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PublisherAvatar } from '@/designs/04-search-subscriptions/parts/publisher-avatar';
import { ItemActions } from '@/designs/15-moderation/parts/item-actions';
import { KindBadge } from '@/designs/15-moderation/parts/kind-badge';
import { RejectDialog } from '@/designs/15-moderation/parts/reject-dialog';
import { initials } from '@/designs/21-publisher-teams/parts/team';
import { Controls } from '@/designs/23-notifications/parts/controls';
import { frameTitle, type Promotion } from '@/designs/mock/data';
import { AllClear, CaseBadge, CaseForm, CaseReasons, SiteReasons } from './parts/case-parts';
import { useCases, useSiteQueue, views, type View } from './parts/cases';
import { ModeratorShell, ScopeTabs, type Scope } from './parts/moderator-shell';
import { moderatorCan, people, useModerators } from './parts/people';
import { TeamPage } from './parts/team-page';

export default function OneAtATime() {
	const [view, setView] = useState<View>('brand');
	return (
		<>
			<Controls value={view} onChange={setView} views={views} />
			{view === 'team' ? (
				<TeamPage />
			) : view === 'users' ? (
				<UsersPage />
			) : (
				<Review key={view} both={view === 'both'} />
			)}
		</>
	);
}

function Review({ both }: { both: boolean }) {
	const cases = useCases();
	const queue = useSiteQueue();
	const [scope, setScope] = useState<Scope>(both ? 'site' : 'brand');
	const [position, setPosition] = useState(0);
	const total = scope === 'brand' ? cases.open.length : queue.open.length;
	// Settling one removes it, so the same position shows the next.
	const index = Math.min(position, Math.max(total - 1, 0));
	const item = scope === 'brand' ? cases.open[index] : undefined;
	const siteItem = scope === 'site' ? queue.open[index] : undefined;
	const promotion = item?.promotion ?? siteItem?.promotion;

	return (
		<ModeratorShell
			dot={cases.open.length > 0}
			actions={
				<>
					{scope === 'site' && queue.decided.length > 0 ? (
						<Button variant="outline" size="sm" onClick={queue.undo}>
							<UndoIcon />
							Undo last
						</Button>
					) : null}
					{both ? (
						<ScopeTabs
							scope={scope}
							onScope={(next) => {
								setScope(next);
								setPosition(0);
							}}
							brand={cases.open.length}
							site={queue.open.length}
						/>
					) : null}
				</>
			}
		>
			{!promotion ? (
				<AllClear>
					{scope === 'brand'
						? 'When readers report one of your promotions, it shows up here.'
						: 'Reports from readers of every brand show up here.'}
				</AllClear>
			) : (
				<div className="flex min-h-0 flex-1 flex-col md:flex-row">
					<aside
						aria-label="Review"
						className="flex shrink-0 flex-col gap-5 border-b p-4 md:w-88 md:overflow-y-auto md:border-e md:border-b-0 md:p-6"
					>
						<div className="flex items-center justify-between text-sm text-muted-foreground">
							<span>
								<span className="font-medium text-foreground tabular-nums">{index + 1}</span> of{' '}
								<span className="tabular-nums">{total}</span> to look at
							</span>
							<span className="flex gap-1">
								<Button
									size="icon-sm"
									variant="ghost"
									aria-label="Previous"
									disabled={index === 0}
									onClick={() => setPosition(index - 1)}
								>
									<ChevronLeftIcon className="rtl:rotate-180" />
								</Button>
								<Button
									size="icon-sm"
									variant="ghost"
									aria-label="Skip to the next"
									disabled={index === total - 1}
									onClick={() => setPosition(index + 1)}
								>
									<ChevronRightIcon className="rtl:rotate-180" />
								</Button>
							</span>
						</div>
						{item ? (
							<>
								<div className="grid gap-2">
									<CaseBadge item={item} />
									<h2 className="leading-snug font-semibold">{item.promotion.title}</h2>
								</div>
								<CaseReasons item={item} />
								<Button variant="outline" size="sm" className="self-start">
									<PencilIcon />
									Fix it in the editor
								</Button>
								<CaseForm key={item.id} item={item} state={cases} stacked />
							</>
						) : siteItem ? (
							<>
								<KindBadge kind={siteItem.kind} className="self-start" />
								<PromotionHeading promotion={promotion} when={siteItem.when} />
								<SiteReasons item={siteItem} />
								<ItemActions queue={queue} item={siteItem} size="default" />
							</>
						) : null}
					</aside>
					<section aria-label="Promotion" className="min-h-96 flex-1 bg-muted p-4">
						<div className="h-full overflow-hidden rounded-lg border shadow-xs">
							<PromotionFrame
								key={item?.id ?? siteItem?.id}
								promotion={promotion}
								title={frameTitle(promotion)}
							/>
						</div>
					</section>
				</div>
			)}
			<RejectDialog queue={queue} />
		</ModeratorShell>
	);
}

function PromotionHeading({ promotion, when }: { promotion: Promotion; when: string }) {
	return (
		<div className="flex items-center gap-3">
			<PublisherAvatar publisher={promotion.publisher} className="size-9" />
			<div className="min-w-0">
				<h2 className="leading-snug font-semibold">{promotion.title}</h2>
				<p className="text-sm text-muted-foreground">
					{promotion.publisher.name} · {when}
				</p>
			</div>
		</div>
	);
}

/** Who moderates the site, above the usual list of everyone. */
function UsersPage() {
	const moderators = useModerators();
	const [email, setEmail] = useState('');
	const [problem, setProblem] = useState('');
	return (
		<ModeratorShell title="Users" active="Users" admin>
			<div className="mx-auto grid w-full max-w-3xl grid-cols-1 gap-8 p-4 pb-32 md:p-6">
				<section aria-labelledby="site-moderators" className="grid grid-cols-1 gap-4">
					<header className="grid gap-1">
						<h2 id="site-moderators" className="text-lg font-semibold">
							Site Moderators
						</h2>
						<p className="text-sm text-muted-foreground">{moderatorCan}</p>
					</header>
					<form
						className="grid gap-2"
						onSubmit={(event) => {
							event.preventDefault();
							const found = people.find((p) => p.email === email.trim().toLowerCase());
							setProblem(found ? '' : 'Nobody has signed up with that email address.');
							if (!found) return;
							moderators.set(found.id, true);
							setEmail('');
						}}
					>
						<label htmlFor="moderator-email" className="text-sm font-medium">
							Add someone
						</label>
						<div className="flex gap-2">
							<Input
								id="moderator-email"
								type="email"
								placeholder="riley@example.com"
								value={email}
								onChange={(event) => setEmail(event.target.value)}
								aria-invalid={problem ? true : undefined}
								aria-describedby="moderator-problem"
							/>
							<Button type="submit">Add</Button>
						</div>
						<output id="moderator-problem" className="text-xs text-destructive">
							{problem}
						</output>
					</form>
					<PeopleList
						ids={moderators.moderators.map((p) => p.id)}
						action={(id, name) => (
							<Button
								size="sm"
								variant="outline"
								aria-label={`Remove ${name} as a Site Moderator`}
								onClick={() => moderators.set(id, false)}
							>
								Remove
							</Button>
						)}
					/>
				</section>
				<section aria-labelledby="everyone" className="grid grid-cols-1 gap-4">
					<h2 id="everyone" className="text-lg font-semibold">
						Everyone
					</h2>
					<PeopleList ids={people.map((p) => p.id)} />
				</section>
			</div>
		</ModeratorShell>
	);
}

function PeopleList({
	ids,
	action
}: {
	ids: string[];
	action?: (id: string, name: string) => React.ReactNode;
}) {
	return (
		<ul className="divide-y rounded-lg border text-sm">
			{people
				.filter((p) => ids.includes(p.id))
				.map((p) => (
					<li key={p.id} className="flex items-center gap-3 p-3">
						<Avatar className="size-8">
							<AvatarFallback className="text-xs">{initials(p.name)}</AvatarFallback>
						</Avatar>
						<span className="min-w-0 flex-1">
							<span className="block truncate font-medium">{p.name}</span>
							<span className="block truncate text-muted-foreground">
								{p.email}
								{p.brand ? ` · ${p.brand}` : ''}
							</span>
						</span>
						{action?.(p.id, p.name)}
					</li>
				))}
			{ids.length ? null : <li className="p-3 text-muted-foreground">No one yet.</li>}
		</ul>
	);
}
