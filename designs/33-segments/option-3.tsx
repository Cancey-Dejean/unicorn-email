'use client';

// 33 Segments · Option 3: Ask, then save groups
//
// A brand writes up to three questions with set answers. New followers see them once, on the
// brand's page, and can skip. In a new Audience page the brand turns answers into named groups
// ("Dining, buying for a business") and sends to a group by name. It says the most about an
// audience and is the only one that can combine answers, but it is the most work for a brand, and
// people who skip are left out of every group.
//
// Mobbin references (researched through the Mobbin MCP):
// - SHEIN — https://mobbin.com/screens/94e1b45f-3940-4c14-9f7c-cc34649ac8fa
//   Taken: a few short questions on one card, each with its answers as buttons, and one Save.
// - Churnkey — https://mobbin.com/screens/b63b2aff-d7c2-4a77-bd50-73b17c4c7934
//   Taken: name the group first, then its conditions, each read as a sentence.
// - Fresha — https://mobbin.com/screens/fb239504-a608-4450-a84a-91a2ac5dc9ff
//   Taken: saved groups as a list to pick one from, each with a line on who is in it.
import { CheckIcon, PencilIcon, PlusIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetFooter,
	SheetHeader,
	SheetTitle
} from '@/components/ui/sheet';
import { StudioShell } from '@/designs/06-studio-lists/parts/studio-shell';
import { Controls } from '@/designs/23-notifications/parts/controls';
import { formatCount } from '@/designs/mock/studio';
import {
	anyOf,
	countLabel,
	everyone,
	listed,
	minimumGroup,
	publisher,
	toggled,
	type Choice
} from './parts/audience';
import { BrandPage } from './parts/brand-page';
import { ChoiceCard } from './parts/choice-card';
import { InterestChips } from './parts/interest-chips';
import { SendPanel } from './parts/send-panel';
import { useOpenAfterMount } from './parts/use-open-after-mount';

type Question = { id: string; asks: string; short: string; many: boolean; answers: Choice[] };
type Answers = Record<string, string[]>;
type Group = { id: string; name: string; rules: Answers };

/** Followers who answered. */
const answered = 7_400;

const answer = (id: string, name: string, count: number): Choice => ({ id, name, says: '', count });
const questions: Question[] = [
	{
		id: 'room',
		asks: 'Which rooms are you furnishing?',
		short: 'Room',
		many: true,
		answers: [
			answer('dining', 'Dining', 3600),
			answer('bedroom', 'Bedroom', 2800),
			answer('living', 'Living room', 3100),
			answer('office', 'Office', 1700)
		]
	},
	{
		id: 'for',
		asks: 'Who are you buying for?',
		short: 'Buying for',
		many: false,
		answers: [
			answer('home', 'My home', 5900),
			answer('gift', 'A gift', 900),
			answer('business', 'A business', 600)
		]
	}
];

const firstGroups: Group[] = [
	{ id: 'dining', name: 'Dining at home', rules: { room: ['dining'], for: ['home'] } },
	{ id: 'trade', name: 'Trade buyers', rules: { room: [], for: ['business'] } },
	{ id: 'bedroom', name: 'Bedroom', rules: { room: ['bedroom'], for: [] } }
];

const pickedOf = (question: Question, rules: Answers) =>
	question.answers.filter((a) => rules[question.id]?.includes(a.id));

/** Answers to one question widen a group; a second question narrows it. */
function sizeOf(rules: Answers) {
	const share = questions.reduce((left, question) => {
		const picked = pickedOf(question, rules);
		if (picked.length === 0) return left;
		const matching = question.many
			? anyOf(picked, answered)
			: picked.reduce((sum, a) => sum + a.count, 0);
		return (left * matching) / answered;
	}, 1);
	return Math.round(answered * share);
}

const isEmpty = (rules: Answers) => questions.every((q) => pickedOf(q, rules).length === 0);

/** "Room is Dining or Office, and Buying for is A business". */
const saidOf = (rules: Answers) =>
	questions
		.flatMap((q) => {
			const names = pickedOf(q, rules).map((a) => a.name);
			return names.length ? [`${q.short} is ${listed(names).replace(' and ', ' or ')}`] : [];
		})
		.join(', and ');

type View = 'asked' | 'audience' | 'send';
const views: { value: View; label: string }[] = [
	{ value: 'asked', label: 'Following' },
	{ value: 'audience', label: 'Brand: audience' },
	{ value: 'send', label: 'Brand: sending' }
];

export default function AskThenSaveGroups() {
	const [view, setView] = useState<View>('asked');
	const [groups, setGroups] = useState(firstGroups);
	return (
		<>
			<Controls value={view} onChange={setView} views={views} />
			{view === 'asked' ? (
				<Asked />
			) : view === 'audience' ? (
				<Audience groups={groups} onChange={setGroups} />
			) : (
				<Sending groups={groups} />
			)}
		</>
	);
}

/** Just after following: the brand's questions, once, on its page. */
function Asked() {
	const [answers, setAnswers] = useState<Answers>({ room: ['dining'] });
	const [stage, setStage] = useState<'asking' | 'saved' | 'skipped'>('asking');
	const choose = (question: Question, id: string) => {
		const now = answers[question.id] ?? [];
		setAnswers({
			...answers,
			[question.id]: question.many ? toggled(now, id) : now.includes(id) ? [] : [id]
		});
	};
	return (
		<BrandPage
			action={
				<Button variant="outline">
					<CheckIcon />
					Following
				</Button>
			}
		>
			{stage === 'asking' ? (
				<section aria-labelledby="asks" className="grid gap-5 rounded-lg border p-4 sm:p-5">
					<div className="grid gap-1">
						<h2 id="asks" className="font-semibold">
							{publisher.name} would like to ask
						</h2>
						<p className="text-sm text-muted-foreground">
							Answer what you like, or skip. They see how many people gave each answer, never who.
						</p>
					</div>
					{questions.map((question) => (
						<div key={question.id} className="grid gap-2">
							<h3 className="text-sm font-medium">
								{question.asks}{' '}
								<span className="font-normal text-muted-foreground">
									{question.many ? 'Pick any' : 'Pick one'}
								</span>
							</h3>
							<InterestChips
								label={question.asks}
								choices={question.answers}
								value={answers[question.id] ?? []}
								onToggle={(id) => choose(question, id)}
							/>
						</div>
					))}
					<div className="flex gap-2">
						<Button disabled={isEmpty(answers)} onClick={() => setStage('saved')}>
							Save answers
						</Button>
						<Button variant="ghost" onClick={() => setStage('skipped')}>
							Skip
						</Button>
					</div>
				</section>
			) : (
				<output className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 text-sm">
					<span>
						{stage === 'saved'
							? `Your answers: ${saidOf(answers)}.`
							: 'Skipped. You get what they send to everyone.'}
					</span>
					<Button size="sm" variant="outline" onClick={() => setStage('asking')}>
						{stage === 'saved' ? 'Change' : 'Answer'}
					</Button>
				</output>
			)}
		</BrandPage>
	);
}

function Audience({ groups, onChange }: { groups: Group[]; onChange: (groups: Group[]) => void }) {
	const [open, setOpen] = useOpenAfterMount();
	const [editing, setEditing] = useState<Group>({
		id: 'new',
		name: 'Dining for business',
		rules: { room: ['dining'], for: ['business'] }
	});
	const edit = (group: Group) => {
		setEditing(group);
		setOpen(true);
	};
	const size = sizeOf(editing.rules);
	const empty = isEmpty(editing.rules);
	return (
		<StudioShell
			title="Audience"
			actions={
				<Button size="sm" onClick={() => edit({ id: 'new', name: '', rules: {} })}>
					<PlusIcon />
					New group
				</Button>
			}
		>
			<div className="mx-auto grid max-w-3xl gap-8 p-4 pb-32 md:p-6 md:pb-32">
				<section aria-labelledby="groups" className="grid gap-3">
					<div>
						<h1 id="groups" className="text-lg font-semibold">
							Groups
						</h1>
						<p className="text-sm text-muted-foreground">
							Made from what followers told you. A group keeps up by itself as people answer.
						</p>
					</div>
					<ul className="divide-y rounded-lg border">
						{groups.map((group) => (
							<li key={group.id} className="flex items-center gap-3 p-3 text-sm">
								<div className="min-w-0 flex-1">
									<p className="font-medium">{group.name}</p>
									<p className="text-muted-foreground">{saidOf(group.rules)}</p>
								</div>
								<span className="text-muted-foreground tabular-nums">
									{countLabel(sizeOf(group.rules))}
								</span>
								<Button
									size="icon-sm"
									variant="ghost"
									aria-label={`Edit ${group.name}`}
									onClick={() => edit(group)}
								>
									<PencilIcon />
								</Button>
							</li>
						))}
					</ul>
				</section>
				<section aria-labelledby="questions" className="grid gap-3">
					<div className="flex items-end justify-between gap-3">
						<div>
							<h2 id="questions" className="text-lg font-semibold">
								Your questions
							</h2>
							<p className="text-sm text-muted-foreground">
								{formatCount(answered)} of {formatCount(everyone)} followers answered. Up to three
								questions.
							</p>
						</div>
						<Button size="sm" variant="outline">
							<PlusIcon />
							Add question
						</Button>
					</div>
					{questions.map((question) => (
						<div key={question.id} className="grid gap-3 rounded-lg border p-4 text-sm">
							<p className="font-medium">{question.asks}</p>
							<ul className="grid gap-2">
								{question.answers.map((a) => (
									<li key={a.id} className="flex items-center gap-3">
										<span className="w-24 shrink-0 truncate">{a.name}</span>
										<span aria-hidden className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
											<span
												className="block h-full rounded-full bg-primary/70"
												style={{ width: `${(a.count / answered) * 100}%` }}
											/>
										</span>
										<span className="w-14 text-end text-muted-foreground tabular-nums">
											{countLabel(a.count)}
										</span>
									</li>
								))}
							</ul>
						</div>
					))}
				</section>
			</div>
			<Sheet open={open} onOpenChange={setOpen}>
				<SheetContent className="overflow-y-auto sm:max-w-md">
					<SheetHeader>
						<SheetTitle>{editing.id === 'new' ? 'New group' : `Edit ${editing.name}`}</SheetTitle>
						<SheetDescription>
							Followers in it gave one of the answers you pick under each question.
						</SheetDescription>
					</SheetHeader>
					<div className="grid gap-5 px-4">
						<div className="grid gap-1.5">
							<Label htmlFor="group-name">Name</Label>
							<Input
								id="group-name"
								maxLength={40}
								value={editing.name}
								onChange={(event) => setEditing({ ...editing, name: event.target.value })}
							/>
						</div>
						{questions.map((question, index) => (
							<div key={question.id} className="grid gap-2">
								<h3 className="text-sm font-medium">
									{index > 0 ? <span className="text-muted-foreground">and </span> : null}
									{question.short} is any of
								</h3>
								<InterestChips
									small
									label={question.asks}
									choices={question.answers}
									value={editing.rules[question.id] ?? []}
									onToggle={(id) =>
										setEditing({
											...editing,
											rules: {
												...editing.rules,
												[question.id]: toggled(editing.rules[question.id] ?? [], id)
											}
										})
									}
								/>
							</div>
						))}
						<p aria-live="polite" className="rounded-md bg-muted p-3 text-sm">
							{empty ? (
								'Pick at least one answer.'
							) : (
								<>
									<span className="font-medium tabular-nums">{countLabel(size)}</span> followers now
									{size < minimumGroup ? `. You can send to it once it has ${minimumGroup}.` : '.'}
								</>
							)}
						</p>
					</div>
					<SheetFooter>
						<Button
							disabled={empty || !editing.name.trim()}
							onClick={() => {
								onChange(
									editing.id === 'new'
										? [...groups, { ...editing, id: `group-${groups.length}` }]
										: groups.map((g) => (g.id === editing.id ? editing : g))
								);
								setOpen(false);
							}}
						>
							Save group
						</Button>
					</SheetFooter>
				</SheetContent>
			</Sheet>
		</StudioShell>
	);
}

function Sending({ groups }: { groups: Group[] }) {
	const [chosen, setChosen] = useState<string | null>(groups[0]?.id ?? null);
	const group = groups.find((g) => g.id === chosen) ?? null;
	return (
		<SendPanel
			count={group ? sizeOf(group.rules) : everyone}
			who={group ? `followers in ${group.name}` : 'followers'}
			note={
				group
					? `The ${formatCount(everyone - answered)} who never answered won’t get it.`
					: 'Everyone who follows you, whether they answered or not.'
			}
		>
			<fieldset className="grid gap-2">
				<legend className="sr-only">Who is it for?</legend>
				<ChoiceCard
					name="who"
					checked={group === null}
					onChoose={() => setChosen(null)}
					title="Everyone"
					hint="All your followers"
					end={formatCount(everyone)}
				/>
				{groups.map((g) => (
					<ChoiceCard
						key={g.id}
						name="who"
						checked={g.id === chosen}
						onChoose={() => setChosen(g.id)}
						title={g.name}
						hint={saidOf(g.rules)}
						end={countLabel(sizeOf(g.rules))}
					/>
				))}
			</fieldset>
		</SendPanel>
	);
}
