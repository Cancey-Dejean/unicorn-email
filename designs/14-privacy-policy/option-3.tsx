'use client';

// 14 Privacy policy · Option 3: The short version first
//
// Four plain cards say the main points, then each section of the full policy opens on its own.
// Sign-up asks for a tick, with the button off until it's given.
//
// Mobbin references (researched through the Mobbin MCP):
// - Uniswap — https://mobbin.com/screens/9fa03c8b-bcbb-4106-8927-bea5e0440c31
//   Taken: short cards, each saying in a sentence or two what happens with your data.
// - GetYourGuide — https://mobbin.com/screens/1261aff1-3d66-43d9-b3b0-46c22631b788
//   Taken: a list of plain rows that each open in place.
// - Basecamp — https://mobbin.com/screens/eb9b2478-3cda-4f70-8684-32cdaadb9ef1
//   Taken: a checkbox on the sign-up form, linking the policy.
import { ChevronDownIcon } from 'lucide-react';
import { useState } from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import {
	bodyClass,
	lastUpdated,
	PolicyLink,
	sections,
	SignUpCard,
	usePolicyView
} from './parts/policy';

const shortVersion = [
	['No selling, no ads', 'We don’t sell your data, show advertising or use advertising trackers.'],
	['Publishers see totals', 'They don’t see who you are, what you read, or who reported them.'],
	[
		'Nothing in your email',
		'Promotions stay in the app. Nothing a publisher sends reaches your email.'
	],
	['You stay in charge', 'Unfollow at any time, download your data, or delete your account.']
];

export default function TheShortVersionFirst() {
	const { view, picker } = usePolicyView();
	const [agreed, setAgreed] = useState(false);
	if (view === 'sign-up') {
		return (
			<>
				<SignUpCard
					disabled={!agreed}
					above={
						<div className="flex items-start gap-2">
							<Checkbox
								id="agree"
								checked={agreed}
								onCheckedChange={(checked) => setAgreed(checked === true)}
							/>
							<Label htmlFor="agree" className="text-xs font-normal text-muted-foreground">
								<span>
									I’ve read the <PolicyLink />.
								</span>
							</Label>
						</div>
					}
				/>
				{picker}
			</>
		);
	}
	return (
		<main className="mx-auto w-full max-w-2xl px-4 py-10">
			<h1 className="text-2xl font-semibold">Privacy policy</h1>
			<p className="mt-1 text-sm text-muted-foreground">Last updated: {lastUpdated}</p>
			<h2 className="mt-8 mb-3 text-lg font-medium">The short version</h2>
			<ul className="grid gap-3 sm:grid-cols-2">
				{shortVersion.map(([title, line]) => (
					<li key={title} className="rounded-lg border p-4">
						<p className="text-sm font-medium">{title}</p>
						<p className="mt-1 text-sm text-muted-foreground">{line}</p>
					</li>
				))}
			</ul>
			<h2 className="mt-8 mb-1 text-lg font-medium">The full policy</h2>
			<div className="divide-y border-y">
				{sections.map((section) => (
					<details key={section.id} className="group">
						<summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-3 text-sm font-medium">
							{section.title}
							<ChevronDownIcon
								aria-hidden
								className="size-4 shrink-0 text-muted-foreground group-open:rotate-180"
							/>
						</summary>
						<div className={`${bodyClass} pb-4`}>{section.body}</div>
					</details>
				))}
			</div>
			{picker}
		</main>
	);
}
