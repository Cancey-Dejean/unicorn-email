'use client';

// 18 Notices and appeals · Option 2: Your standing
//
// One studio page, Standing, says whether the publisher can publish and lists every action
// admins have taken, with appeals in their own tab. A row opens in place with the reason, what
// it means, and the appeal. A dot on Standing in the studio's links points the way.
//
// Mobbin references (researched through the Mobbin MCP):
// - Upwork — https://mobbin.com/screens/4a11dba0-b37b-4a99-91bf-a00f5d7bb103
//   Taken: "Platform access" and "Account standing" side by side above an enforcement history,
//   with violations and submitted appeals as two tabs.
// - Threads — https://mobbin.com/screens/ed92efa2-20ab-4826-92ec-098e576584e0
//   Taken: "Actions we've taken" as plain rows in the account's own settings.
// - Stripe — https://mobbin.com/screens/b24bf79e-1acc-4d99-9f38-b81aa68daaf8
//   Taken: what happened and what to do now, with the review's steps beside it.
import { ChevronDownIcon, CircleCheckIcon, CircleSlashIcon } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { StudioShell } from '@/designs/06-studio-lists/parts/studio-shell';
import { cn } from '@/lib/utils';
import { AdminAppeal } from './parts/admin-appeal';
import { AppealBadge } from './parts/appeal-badge';
import { AppealForm } from './parts/appeal-form';
import { AppealOutcome } from './parts/appeal-outcome';
import { useAppeal, type Appeal } from './parts/appeals';
import { Controls, type View } from './parts/controls';

export default function YourStanding() {
	const appeal = useAppeal();
	const [view, setView] = useState<View>('publisher');
	const controls = <Controls appeal={appeal} view={view} onView={setView} />;

	if (view === 'admin') {
		return (
			<>
				{controls}
				<AdminAppeal appeal={appeal} />
			</>
		);
	}

	const { notice, status } = appeal;
	const suspended = notice.kind === 'suspension' && status !== 'reversed';
	return (
		<StudioShell title="Standing">
			{controls}
			<div className="mx-auto grid max-w-3xl gap-6 p-4 md:p-6">
				<div className="grid gap-3 sm:grid-cols-2">
					<section className="rounded-lg border p-4">
						<h2 className="text-sm font-medium">Publishing</h2>
						<p
							className={cn(
								'mt-2 flex items-center gap-1.5 font-semibold',
								suspended ? 'text-destructive' : 'text-emerald-700 dark:text-emerald-400'
							)}
						>
							{suspended ? (
								<CircleSlashIcon className="size-4" />
							) : (
								<CircleCheckIcon className="size-4" />
							)}
							{suspended ? 'Suspended' : 'You can publish'}
						</p>
						<p className="mt-1 text-sm text-muted-foreground">
							{suspended
								? 'Nothing can be published or scheduled until this is resolved.'
								: 'Sends from verified publishers go out without review.'}
						</p>
					</section>
					<section className="rounded-lg border p-4">
						<h2 className="text-sm font-medium">What admins look for</h2>
						<p className="mt-2 text-sm text-muted-foreground">
							Offers that match your site, your own brand, nothing harmful. Each action below says
							which it was about.
						</p>
					</section>
				</div>
				<Tabs defaultValue="actions" className="gap-3">
					<TabsList>
						<TabsTrigger value="actions">Actions taken 1</TabsTrigger>
						<TabsTrigger value="appeals">Appeals {status === 'none' ? 0 : 1}</TabsTrigger>
					</TabsList>
					<TabsContent value="actions">
						<ActionRow appeal={appeal} />
					</TabsContent>
					<TabsContent value="appeals">
						{status === 'none' ? (
							<p className="rounded-lg border p-6 text-center text-sm text-muted-foreground">
								No appeals. You can appeal any action from Actions taken, once.
							</p>
						) : (
							<div className="grid gap-3 rounded-lg border p-4">
								<div className="flex flex-wrap items-center justify-between gap-2">
									<p className="font-medium">{notice.title}</p>
									<AppealBadge status={status} />
								</div>
								<AppealOutcome appeal={appeal} />
							</div>
						)}
					</TabsContent>
				</Tabs>
			</div>
		</StudioShell>
	);
}

function ActionRow({ appeal }: { appeal: Appeal }) {
	const { notice, status } = appeal;
	const [open, setOpen] = useState(true);
	return (
		<div className="rounded-lg border">
			<button
				type="button"
				aria-expanded={open}
				onClick={() => setOpen(!open)}
				className="flex w-full items-center gap-3 p-4 text-start outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
			>
				<span className="min-w-0 flex-1">
					<span className="block font-medium">{notice.title}</span>
					<span className="block truncate text-sm text-muted-foreground">
						{notice.reason} · {notice.decidedOn}
						{notice.kind === 'takedown' ? ` · ${notice.subject}` : ''}
					</span>
				</span>
				{status === 'none' ? (
					<Badge variant="outline" className="text-destructive">
						{notice.kind === 'takedown' ? 'Taken down' : 'Suspended'}
					</Badge>
				) : (
					<AppealBadge status={status} />
				)}
				<ChevronDownIcon
					className={cn('size-4 shrink-0 transition-transform', open && 'rotate-180')}
				/>
			</button>
			{open ? (
				<div className="grid gap-4 border-t p-4 text-sm">
					<div>
						<h3 className="text-xs font-medium text-muted-foreground">Why</h3>
						<p>{notice.explanation}</p>
					</div>
					<div>
						<h3 className="text-xs font-medium text-muted-foreground">What it means</h3>
						<ul className="list-disc space-y-1 ps-5">
							{notice.effects.map((line) => (
								<li key={line}>{line}</li>
							))}
						</ul>
					</div>
					{status === 'none' ? (
						<AppealForm appeal={appeal} id="standing-appeal" />
					) : (
						<AppealOutcome appeal={appeal} />
					)}
				</div>
			) : null}
		</div>
	);
}
