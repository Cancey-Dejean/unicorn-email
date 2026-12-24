'use client';

// 33 Segments · Option 1: Topics from each brand
//
// A brand lists the few topics it writes about. Following asks "Everything, or only some
// topics?", and the subscriber can change it later in Subscriptions. When publishing, the brand
// picks everyone or some topics. Someone who never chose still gets everything, so topics only
// ever mean less mail, and nobody misses out by not answering.
//
// Mobbin references (researched through the Mobbin MCP):
// - 1Password — https://mobbin.com/screens/9fae8e29-e77b-43c2-b467-024cf1f3b6db
//   Taken: one bordered list of topics, each a checkbox, a name and a line on what it is.
// - Square — https://mobbin.com/screens/212a7ddd-dea8-4458-8175-81e12c0c6198
//   Taken: everyone or a part of them as two cards, with the total audience under them.
// - Maze — https://mobbin.com/screens/a0e8e7e9-6f03-422f-aaa6-24786af0e4b9
//   Taken: one control for all of it above the separate ones.
import { CheckIcon, ChevronDownIcon, PencilIcon, PlusIcon, Trash2Icon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { InboxShell } from '@/designs/02-inbox/parts/inbox-shell';
import { PublisherAvatar } from '@/designs/04-search-subscriptions/parts/publisher-avatar';
import { StudioShell } from '@/designs/06-studio-lists/parts/studio-shell';
import { Controls } from '@/designs/23-notifications/parts/controls';
import { followedPublishers } from '@/designs/mock/data';
import { formatCount } from '@/designs/mock/studio';
import { cn } from '@/lib/utils';
import { anyOf, countLabel, everyone, listed, publisher, type Choice } from './parts/audience';
import { BrandPage } from './parts/brand-page';
import { CheckRows } from './parts/check-rows';
import { ChoiceCard } from './parts/choice-card';
import { SendPanel } from './parts/send-panel';
import { useOpenAfterMount } from './parts/use-open-after-mount';

const maxTopics = 8;
/** Followers who picked topics; the rest get everything. */
const chose = 11_100;
const getEverything = everyone - chose;

const topics: Choice[] = [
	{ id: 'dining', name: 'Dining', says: 'Tables, chairs and benches', count: 5200 },
	{ id: 'bedroom', name: 'Bedroom', says: 'Beds, nightstands and wardrobes', count: 3900 },
	{ id: 'storage', name: 'Storage', says: 'Shelves, sideboards and hooks', count: 2600 },
	{
		id: 'sales',
		name: 'Sales and seconds',
		says: 'Offers, and pieces with small marks',
		count: 6400
	},
	{ id: 'workshops', name: 'Workshops', says: 'Open days and classes in our workshop', count: 6 }
];

type View = 'follow' | 'later' | 'topics' | 'send';
const views: { value: View; label: string }[] = [
	{ value: 'follow', label: 'Following' },
	{ value: 'later', label: 'Changing' },
	{ value: 'topics', label: 'Topics' },
	{ value: 'send', label: 'Sending' }
];

export default function TopicsFromEachBrand() {
	const [view, setView] = useState<View>('follow');
	return (
		<>
			<Controls value={view} onChange={setView} views={views} />
			{view === 'follow' ? (
				<Following />
			) : view === 'later' ? (
				<Subscriptions />
			) : view === 'topics' ? (
				<TopicsPage />
			) : (
				<Sending />
			)}
		</>
	);
}

/** Everything, or only some topics: the same question at the follow and later. */
function TopicChoice({
	all,
	onAll,
	value,
	onChange
}: {
	all: boolean;
	onAll: (all: boolean) => void;
	value: string[];
	onChange: (value: string[]) => void;
}) {
	return (
		<fieldset className="grid gap-2">
			<legend className="mb-2 text-sm font-medium">What would you like from them?</legend>
			<div className="grid grid-cols-2 gap-2">
				<ChoiceCard
					name="topics"
					checked={all}
					onChoose={() => onAll(true)}
					title="Everything"
					hint="All they send"
				/>
				<ChoiceCard
					name="topics"
					checked={!all}
					onChoose={() => onAll(false)}
					title="Only some topics"
					hint="You pick which"
				/>
			</div>
			{all ? null : <CheckRows label="Topics" choices={topics} value={value} onChange={onChange} />}
		</fieldset>
	);
}

function Following() {
	const [open, setOpen] = useOpenAfterMount();
	const [following, setFollowing] = useState(false);
	const [all, setAll] = useState(false);
	const [chosen, setChosen] = useState(['dining', 'sales']);
	const names = topics.filter((t) => chosen.includes(t.id)).map((t) => t.name);
	const empty = !all && chosen.length === 0;
	return (
		<BrandPage
			action={
				<Button variant={following ? 'outline' : 'default'} onClick={() => setOpen(true)}>
					{following ? <CheckIcon /> : <PlusIcon />}
					{following ? 'Following' : 'Follow'}
				</Button>
			}
		>
			{following ? (
				<output className="rounded-lg border p-3 text-sm">
					You get {all ? 'everything' : listed(names)} from {publisher.name}. Change it any time in
					Subscriptions.
				</output>
			) : null}
			<Dialog open={open} onOpenChange={setOpen}>
				<DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-md">
					<DialogHeader>
						<DialogTitle>Follow {publisher.name}?</DialogTitle>
						<DialogDescription>
							Their promotions arrive in your Unicorn Email inbox. They never see who you are, only
							how many people chose each topic.
						</DialogDescription>
					</DialogHeader>
					<TopicChoice all={all} onAll={setAll} value={chosen} onChange={setChosen} />
					{empty ? (
						<p id="pick-one" className="text-xs text-muted-foreground">
							Pick at least one topic, or choose Everything.
						</p>
					) : null}
					<DialogFooter>
						<Button variant="outline" onClick={() => setOpen(false)}>
							Cancel
						</Button>
						<Button
							disabled={empty}
							aria-describedby={empty ? 'pick-one' : undefined}
							onClick={() => {
								setFollowing(true);
								setOpen(false);
							}}
						>
							{following ? 'Save' : 'Follow'}
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</BrandPage>
	);
}

/** Subscriptions, as today, with a topics button on the brands that have topics. */
function Subscriptions() {
	const [open, setOpen] = useState(true);
	const [all, setAll] = useState(false);
	const [chosen, setChosen] = useState(['dining', 'sales']);
	return (
		<InboxShell title="Subscriptions">
			<div className="min-h-0 flex-1 overflow-y-auto">
				<div className="mx-auto max-w-3xl px-4 py-8 pb-32">
					<h1 className="text-lg font-semibold">Publishers you follow</h1>
					<p className="mt-1 text-sm text-muted-foreground">
						Some let you choose topics. Changing topics doesn’t unfollow, and starts with their next
						promotion.
					</p>
					<ul className="mt-6 divide-y rounded-lg border">
						{followedPublishers.map((p) => {
							const has = p.slug === publisher.slug;
							return (
								<li key={p.slug} className="p-3">
									<div className="flex items-center gap-3">
										<PublisherAvatar publisher={p} className="size-10" />
										<div className="min-w-0 flex-1 text-sm">
											<p className="truncate font-medium">{p.name}</p>
											<p className="truncate text-muted-foreground">{p.cadence}</p>
										</div>
										{has ? (
											<Button
												size="sm"
												variant="outline"
												aria-expanded={open}
												aria-controls="topics-of-brand"
												onClick={() => setOpen(!open)}
											>
												<span className="sr-only">Topics from {p.name}: </span>
												{all ? 'Everything' : `${chosen.length} of ${topics.length} topics`}
												<ChevronDownIcon
													className={cn('motion-safe:transition-transform', open && 'rotate-180')}
												/>
											</Button>
										) : null}
									</div>
									{has && open ? (
										<div id="topics-of-brand" className="mt-4 sm:ms-13">
											<TopicChoice
												all={all}
												onAll={setAll}
												value={chosen}
												// Unticking the last one would mean nothing at all; that's Unfollow.
												onChange={(next) => next.length > 0 && setChosen(next)}
											/>
											<p className="mt-2 text-xs text-muted-foreground">
												Saved as you choose. For nothing at all, unfollow instead.
											</p>
										</div>
									) : null}
								</li>
							);
						})}
					</ul>
				</div>
			</div>
		</InboxShell>
	);
}

function TopicsPage() {
	const [list, setList] = useState(topics);
	const [adding, setAdding] = useState(false);
	const [name, setName] = useState('');
	const [says, setSays] = useState('');
	const full = list.length >= maxTopics;
	return (
		<StudioShell
			title="Topics"
			actions={
				<Button size="sm" disabled={full || adding} onClick={() => setAdding(true)}>
					<PlusIcon />
					Add topic
				</Button>
			}
		>
			<div className="mx-auto grid max-w-3xl gap-6 p-4 pb-32 md:p-6 md:pb-32">
				<header className="grid gap-1">
					<h1 className="text-lg font-semibold">What do you write about?</h1>
					<p className="text-sm text-muted-foreground">
						Followers can ask for only some of these. {formatCount(chose)} of{' '}
						{formatCount(everyone)} have; the other {formatCount(getEverything)} get everything you
						send. Up to {maxTopics} topics.
					</p>
				</header>
				{adding ? (
					<form
						className="grid gap-3 rounded-lg border p-4"
						onSubmit={(event) => {
							event.preventDefault();
							setList([...list, { id: `new-${list.length}`, name, says, count: 0 }]);
							setName('');
							setSays('');
							setAdding(false);
						}}
					>
						<div className="grid gap-3 sm:grid-cols-2">
							<div className="grid gap-1.5">
								<Label htmlFor="topic-name">Name</Label>
								<Input
									id="topic-name"
									required
									maxLength={40}
									value={name}
									onChange={(event) => setName(event.target.value)}
								/>
							</div>
							<div className="grid gap-1.5">
								<Label htmlFor="topic-says">What it covers</Label>
								<Input
									id="topic-says"
									required
									maxLength={80}
									value={says}
									onChange={(event) => setSays(event.target.value)}
								/>
							</div>
						</div>
						<div className="flex gap-2">
							<Button type="submit" size="sm">
								Add
							</Button>
							<Button type="button" size="sm" variant="ghost" onClick={() => setAdding(false)}>
								Cancel
							</Button>
						</div>
					</form>
				) : null}
				<ul className="divide-y rounded-lg border">
					{list.map((topic) => (
						<li key={topic.id} className="flex items-center gap-3 p-3 text-sm">
							<div className="min-w-0 flex-1">
								<p className="font-medium">{topic.name}</p>
								<p className="text-muted-foreground">{topic.says}</p>
							</div>
							<span className="text-end text-muted-foreground tabular-nums">
								{countLabel(topic.count)}
								<span className="block text-xs">chose it</span>
							</span>
							<Button size="icon-sm" variant="ghost" aria-label={`Edit ${topic.name}`}>
								<PencilIcon />
							</Button>
							<Button
								size="icon-sm"
								variant="ghost"
								aria-label={`Remove ${topic.name}`}
								onClick={() => setList(list.filter((other) => other.id !== topic.id))}
							>
								<Trash2Icon />
							</Button>
						</li>
					))}
				</ul>
				<p className="text-xs text-muted-foreground">
					You see totals, never who chose what, and no exact number under ten.
				</p>
			</div>
		</StudioShell>
	);
}

function Sending() {
	const [all, setAll] = useState(false);
	const [chosen, setChosen] = useState(['dining', 'sales']);
	const picked = topics.filter((t) => chosen.includes(t.id));
	const count = all ? everyone : getEverything + anyOf(picked, chose);
	return (
		<SendPanel
			count={count}
			who="followers"
			note={
				all
					? 'Everyone who follows you, whatever topics they chose.'
					: `Those who chose ${listed(picked.map((t) => t.name)) || 'a topic'}, and the ${formatCount(getEverything)} who get everything.`
			}
			problem={!all && picked.length === 0 ? 'Pick at least one topic, or choose Everyone.' : null}
		>
			<fieldset className="grid gap-2">
				<legend className="sr-only">Who is it for?</legend>
				<div className="grid grid-cols-2 gap-2">
					<ChoiceCard
						name="who"
						checked={all}
						onChoose={() => setAll(true)}
						title="Everyone"
						hint="All your followers"
					/>
					<ChoiceCard
						name="who"
						checked={!all}
						onChoose={() => setAll(false)}
						title="By topic"
						hint="What it’s about"
					/>
				</div>
				{all ? null : (
					<CheckRows
						counts
						label="Topics it’s about"
						choices={topics}
						value={chosen}
						onChange={(next) => setChosen(next)}
					/>
				)}
			</fieldset>
		</SendPanel>
	);
}
