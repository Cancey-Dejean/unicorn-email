'use client';

// 33 Segments · Option 2: Interests, once for every brand
//
// The subscriber keeps one list of interests, from a list Unicorn Email writes, and chooses which
// brands may send by it. Following a brand says so and lets them keep it off. A brand sets nothing
// up: when publishing it picks interests from the same list. The least work for everyone, but the
// words are general ("Furniture", not "Dining tables"), and one list is shared with many brands.
//
// Mobbin references (researched through the Mobbin MCP):
// - Etsy — https://mobbin.com/screens/73324e9a-8d31-41be-a056-3473c0b2c84f
//   Taken: interests as chips under plain headings, the chosen ones filled dark.
// - Amazon Alexa — https://mobbin.com/screens/9ec5821f-de9a-42b1-9f11-5733bbb0794a
//   Taken: a real button for not now beside the main one, so nobody is pushed into it.
// - Klaviyo — https://mobbin.com/screens/e16e0914-cc25-4e76-ac06-27ae9f05caaa
//   Taken: each group's size beside its name, and one estimated total.
import { CheckIcon, PlusIcon } from 'lucide-react';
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
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { InboxShell } from '@/designs/02-inbox/parts/inbox-shell';
import { PublisherAvatar } from '@/designs/04-search-subscriptions/parts/publisher-avatar';
import { Controls } from '@/designs/23-notifications/parts/controls';
import { followedPublishers } from '@/designs/mock/data';
import { formatCount } from '@/designs/mock/studio';
import {
	anyOf,
	countLabel,
	everyone,
	listed,
	publisher,
	toggled,
	type Choice
} from './parts/audience';
import { BrandPage } from './parts/brand-page';
import { ChoiceCard } from './parts/choice-card';
import { InterestChips } from './parts/interest-chips';
import { SendPanel } from './parts/send-panel';
import { useOpenAfterMount } from './parts/use-open-after-mount';

/** Followers of this brand who let it use their interests. */
const shared = 8_300;

const interest = (id: string, name: string, count: number): Choice => ({
	id,
	name,
	says: '',
	count
});
const interestGroups: { name: string; interests: Choice[] }[] = [
	{
		name: 'Home',
		interests: [
			interest('furniture', 'Furniture', 5600),
			interest('kitchen', 'Kitchen and table', 4100),
			interest('plants', 'Plants and garden', 2300),
			interest('making', 'Making and repair', 1900)
		]
	},
	{
		name: 'Food and drink',
		interests: [
			interest('coffee', 'Coffee and tea', 2700),
			interest('baking', 'Baking', 1400),
			interest('cooking', 'Cooking', 3200)
		]
	},
	{
		name: 'Out and about',
		interests: [
			interest('running', 'Running', 900),
			interest('hiking', 'Walking and hiking', 1600),
			interest('cycling', 'Cycling', 700)
		]
	},
	{
		name: 'How you like to buy',
		interests: [
			interest('offers', 'Sales and offers', 4800),
			interest('new', 'New arrivals first', 2100),
			interest('events', 'Events and classes', 7)
		]
	}
];
const interests = interestGroups.flatMap((group) => group.interests);
const start = ['furniture', 'coffee', 'hiking', 'offers'];

type View = 'interests' | 'follow' | 'send';
const views: { value: View; label: string }[] = [
	{ value: 'interests', label: 'Your interests' },
	{ value: 'follow', label: 'Following' },
	{ value: 'send', label: 'Brand: sending' }
];

export default function InterestsOnce() {
	const [view, setView] = useState<View>('interests');
	const [chosen, setChosen] = useState(start);
	return (
		<>
			<Controls value={view} onChange={setView} views={views} />
			{view === 'interests' ? (
				<InterestsPage chosen={chosen} onChange={setChosen} />
			) : view === 'follow' ? (
				<Following chosen={chosen} onChangeInterests={() => setView('interests')} />
			) : (
				<Sending />
			)}
		</>
	);
}

function InterestsPage({
	chosen,
	onChange
}: {
	chosen: string[];
	onChange: (value: string[]) => void;
}) {
	const [allowed, setAllowed] = useState(
		followedPublishers.filter((p) => p.slug !== 'kiln-ceramics').map((p) => p.slug)
	);
	return (
		<InboxShell title="Your interests">
			<div className="min-h-0 flex-1 overflow-y-auto">
				<div className="mx-auto grid w-full max-w-2xl gap-8 p-4 pb-32 lg:p-8 lg:pb-32">
					<header className="grid gap-1">
						<h1 className="text-xl font-semibold">What are you interested in?</h1>
						<p className="text-sm text-muted-foreground">
							Brands you follow can use this to send you less of what you don’t want. It’s only what
							you pick here, never what you open or click.
						</p>
					</header>
					{interestGroups.map((group) => (
						<section key={group.name} className="grid gap-3">
							<h2 className="text-sm font-medium">{group.name}</h2>
							<InterestChips
								label={group.name}
								choices={group.interests}
								value={chosen}
								onToggle={(id) => onChange(toggled(chosen, id))}
							/>
						</section>
					))}
					<section aria-labelledby="who-uses" className="grid gap-3 border-t pt-8">
						<div className="grid gap-0.5">
							<h2 id="who-uses" className="text-sm font-medium">
								Who can use them
							</h2>
							<p className="text-sm text-muted-foreground">
								Off means that brand sends you everything, as now. No brand sees your list or your
								name, only how many followers picked each interest.
							</p>
						</div>
						<ul className="divide-y rounded-lg border">
							{followedPublishers.map((p) => (
								<li key={p.slug} className="flex items-center gap-3 p-3 text-sm">
									<PublisherAvatar publisher={p} className="size-9" />
									<Label htmlFor={`use-${p.slug}`} className="min-w-0 flex-1 truncate">
										{p.name}
									</Label>
									<Switch
										id={`use-${p.slug}`}
										checked={allowed.includes(p.slug)}
										onCheckedChange={() => setAllowed(toggled(allowed, p.slug))}
									/>
								</li>
							))}
						</ul>
					</section>
				</div>
			</div>
		</InboxShell>
	);
}

function Following({
	chosen,
	onChangeInterests
}: {
	chosen: string[];
	onChangeInterests: () => void;
}) {
	const [open, setOpen] = useOpenAfterMount();
	const [following, setFollowing] = useState(false);
	const [use, setUse] = useState(true);
	const names = interests.filter((i) => chosen.includes(i.id)).map((i) => i.name);
	return (
		<BrandPage
			action={
				<Button variant={following ? 'outline' : 'default'} onClick={() => setOpen(true)}>
					{following ? <CheckIcon /> : <PlusIcon />}
					{following ? 'Following' : 'Follow'}
				</Button>
			}
		>
			<Dialog open={open} onOpenChange={setOpen}>
				<DialogContent className="sm:max-w-md">
					<DialogHeader>
						<DialogTitle>Follow {publisher.name}?</DialogTitle>
						<DialogDescription>
							Their promotions arrive in your Unicorn Email inbox, and they never see who you are.
						</DialogDescription>
					</DialogHeader>
					<div className="grid gap-3 rounded-lg border p-3 text-sm">
						<div className="flex items-start justify-between gap-4">
							<div className="grid gap-0.5">
								<Label htmlFor="use-interests">Let them send by my interests</Label>
								<p className="text-muted-foreground">
									{use
										? 'You get what matches, and anything they send to everyone.'
										: 'You get everything they send.'}
								</p>
							</div>
							<Switch id="use-interests" checked={use} onCheckedChange={setUse} />
						</div>
						{use ? (
							<div className="border-t pt-3">
								<p>{names.length ? listed(names) : 'You haven’t picked any interests yet.'}</p>
								<Button variant="link" className="h-auto p-0" onClick={onChangeInterests}>
									{names.length ? 'Change your interests' : 'Pick some'}
								</Button>
							</div>
						) : null}
					</div>
					<DialogFooter>
						<Button variant="outline" onClick={() => setOpen(false)}>
							Not now
						</Button>
						<Button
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

function Sending() {
	const [all, setAll] = useState(false);
	const [chosen, setChosen] = useState(['furniture', 'kitchen']);
	const picked = interests.filter((i) => chosen.includes(i.id));
	const rest = everyone - shared;
	return (
		<SendPanel
			count={all ? everyone : rest + anyOf(picked, shared)}
			who="followers"
			note={
				all
					? 'Everyone who follows you, whatever their interests.'
					: `Those interested in ${listed(picked.map((i) => i.name)) || 'something you pick'}, and the ${formatCount(rest)} who get everything.`
			}
			problem={
				!all && picked.length === 0 ? 'Pick at least one interest, or choose Everyone.' : null
			}
		>
			<fieldset className="grid gap-3">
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
						title="By interest"
						hint="From the shared list"
					/>
				</div>
				{all
					? null
					: interestGroups.map((group) => (
							<div key={group.name} className="grid gap-2">
								<p className="text-xs font-medium text-muted-foreground">{group.name}</p>
								<InterestChips
									small
									label={group.name}
									choices={group.interests}
									value={chosen}
									onToggle={(id) => setChosen(toggled(chosen, id))}
									end={(choice) => countLabel(choice.count)}
								/>
							</div>
						))}
			</fieldset>
		</SendPanel>
	);
}
