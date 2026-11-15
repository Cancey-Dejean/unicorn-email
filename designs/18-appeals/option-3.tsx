'use client';

// 18 Notices and appeals · Option 3: Notices
//
// A bell in the studio's header collects notices from Unicorn Email, unread ones counted. A
// notice opens as its own page: what was decided and why, then a timeline of what happened
// since, with the appeal as its next step. Later notices (an appeal decided) land in the same
// list.
//
// Mobbin references (researched through the Mobbin MCP):
// - Contra — https://mobbin.com/screens/ea5ec766-95eb-44d1-82f6-540764e47b74
//   Taken: decisions about your work ("rejected by Contra") arriving as notifications, unread
//   marked, each linking to the thing.
// - Hashnode — https://mobbin.com/screens/751b5d77-fd9b-4e62-8145-9c14932a17eb
//   Taken: one plain list of notices with a sentence each and when.
// - Hashnode — https://mobbin.com/screens/29c5d0e4-816c-44ae-b0fd-790482eb2bf2
//   Taken: a calm form page: a message box, Submit, and how long a reply takes.
import { ArrowLeftIcon, BellIcon, CircleIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { StudioShell } from '@/designs/06-studio-lists/parts/studio-shell';
import { cn } from '@/lib/utils';
import { AdminAppeal } from './parts/admin-appeal';
import { AppealBadge } from './parts/appeal-badge';
import { AppealForm } from './parts/appeal-form';
import { AppealOutcome } from './parts/appeal-outcome';
import { useAppeal, type Appeal } from './parts/appeals';
import { Controls, type View } from './parts/controls';

export default function Notices() {
	const appeal = useAppeal();
	const [view, setView] = useState<View>('publisher');
	const [reading, setReading] = useState(false);
	const [read, setRead] = useState(false);
	const [listOpen, setListOpen] = useState(false);
	const controls = <Controls appeal={appeal} view={view} onView={setView} />;

	if (view === 'admin') {
		return (
			<>
				{controls}
				<AdminAppeal appeal={appeal} />
			</>
		);
	}

	const lines = noticeLines(appeal);
	const unread = read ? 0 : lines.length;
	const open = () => {
		setRead(true);
		setReading(true);
		setListOpen(false);
	};

	return (
		<StudioShell
			title={reading ? 'Notice' : 'Dashboard'}
			actions={
				<Popover open={listOpen} onOpenChange={setListOpen}>
					<PopoverTrigger
						render={
							<Button
								variant="ghost"
								size="icon"
								className="relative"
								aria-label={unread ? `Notices, ${unread} unread` : 'Notices'}
							/>
						}
					>
						<BellIcon />
						{unread ? (
							<span className="absolute end-1 top-1 flex size-4 items-center justify-center rounded-full bg-destructive text-[10px] font-semibold text-white">
								{unread}
							</span>
						) : null}
					</PopoverTrigger>
					<PopoverContent align="end" className="w-80 p-0">
						<p className="border-b px-3 py-2 text-sm font-medium">Notices from Unicorn Email</p>
						<ul className="divide-y">
							{lines.map((line) => (
								<li key={line.text}>
									<button
										type="button"
										onClick={open}
										className="flex w-full gap-2 p-3 text-start text-sm outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
									>
										<CircleIcon
											className={cn(
												'mt-1.5 size-2 shrink-0 fill-current',
												read ? 'text-transparent' : 'text-destructive'
											)}
										/>
										<span>
											<span className="block">{line.text}</span>
											<span className="text-xs text-muted-foreground">{line.when}</span>
										</span>
									</button>
								</li>
							))}
						</ul>
					</PopoverContent>
				</Popover>
			}
		>
			{controls}
			{reading ? (
				<NoticePage appeal={appeal} onBack={() => setReading(false)} />
			) : (
				<div className="mx-auto max-w-3xl p-4 text-sm text-muted-foreground md:p-6">
					<p>
						Your dashboard, as today. The bell above has {unread ? `${unread} unread` : 'no new'}{' '}
						notices.
					</p>
				</div>
			)}
		</StudioShell>
	);
}

/** The bell's lines: the decision, then the appeal's outcome once there is one. */
function noticeLines({ notice, status }: Appeal) {
	const lines = [
		{
			text:
				notice.kind === 'takedown'
					? `“${notice.subject}” was taken down: ${notice.reason}`
					: `${notice.subject} was suspended: ${notice.reason}`,
			when: notice.decidedOn
		}
	];
	if (status === 'upheld')
		lines.unshift({ text: 'Your appeal was decided: the decision stands', when: 'Nov 14' });
	if (status === 'reversed')
		lines.unshift({ text: 'Your appeal was decided: reversed', when: 'Nov 14' });
	return lines;
}

function NoticePage({ appeal, onBack }: { appeal: Appeal; onBack: () => void }) {
	const { notice, status } = appeal;
	const steps = [
		{ label: `Decided: ${notice.reason}`, when: notice.decidedOn, done: true },
		{ label: 'You appealed', when: status === 'none' ? '' : 'Nov 13', done: status !== 'none' },
		{
			label:
				status === 'upheld'
					? 'The decision stands'
					: status === 'reversed'
						? 'Reversed'
						: 'An admin decides',
			when: status === 'upheld' || status === 'reversed' ? 'Nov 14' : 'Usually within two days',
			done: status === 'upheld' || status === 'reversed'
		}
	];
	return (
		<div className="mx-auto grid max-w-2xl gap-6 p-4 md:p-6">
			<Button variant="ghost" size="sm" className="justify-self-start" onClick={onBack}>
				<ArrowLeftIcon className="rtl:rotate-180" />
				Dashboard
			</Button>
			<div className="flex flex-wrap items-start justify-between gap-2">
				<div>
					<h1 className="text-xl font-semibold">{notice.title}</h1>
					<p className="text-sm text-muted-foreground">{notice.subject}</p>
				</div>
				<AppealBadge status={status} />
			</div>
			<section className="grid gap-2 text-sm">
				<h2 className="font-medium">Why</h2>
				<p>
					<span className="font-medium">{notice.reason}.</span> {notice.explanation}
				</p>
				<ul className="list-disc space-y-1 ps-5 text-muted-foreground">
					{notice.effects.map((line) => (
						<li key={line}>{line}</li>
					))}
				</ul>
			</section>
			<section aria-labelledby="since" className="grid gap-2 text-sm">
				<h2 id="since" className="font-medium">
					What happened since
				</h2>
				<ol className="grid gap-2">
					{steps.map((step) => (
						<li key={step.label} className="flex items-center gap-2">
							<CircleIcon
								className={cn(
									'size-2.5 shrink-0',
									step.done ? 'fill-current text-foreground' : 'text-muted-foreground'
								)}
							/>
							<span className={cn('flex-1', !step.done && 'text-muted-foreground')}>
								{step.label}
							</span>
							<span className="text-xs text-muted-foreground">{step.when}</span>
						</li>
					))}
				</ol>
			</section>
			<section className="rounded-lg border p-4">
				{status === 'none' ? (
					<AppealForm appeal={appeal} id="notice-appeal" />
				) : (
					<AppealOutcome appeal={appeal} />
				)}
			</section>
		</div>
	);
}
