'use client';

// The draft policy (docs/privacy-policy.md), shared by the three options, and the sign-up card each
// shows its link on. A highlighted blank is a detail the owner still has to fill in.
import Link from 'next/link';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';

export const lastUpdated = '[date]';

export function Blank({ children }: { children: React.ReactNode }) {
	return <mark className="rounded-sm bg-muted px-1 text-foreground">[{children}]</mark>;
}

const holdings = [
	[
		'Your account: name, email address and picture, and your sign-in details, handled by Clerk',
		'To sign you in',
		'Providing the service'
	],
	[
		'Who you follow: when you agreed, where in the app, and when you stopped',
		'To deliver only what you agreed to, and to show that you agreed',
		'Consent'
	],
	[
		'Your inbox: what you received, and what you read, favorited, archived or hid',
		'To run your inbox',
		'Providing the service'
	],
	[
		'Reports you make: the reason and any note',
		'To review promotions that may break the rules',
		'Legitimate interests'
	],
	[
		"If you apply to publish: your publisher's name, category, website and what you'll publish",
		'To review your application',
		'Providing the service'
	],
	[
		"If you publish: your publisher's details, your role, your templates, images and promotions, and who changed them",
		'To run the studio and show who did what',
		'Providing the service'
	],
	[
		'Counts of recent actions, such as follows and uploads',
		'To limit abuse',
		'Legitimate interests'
	]
];

export const sections: { id: string; title: string; body: React.ReactNode }[] = [
	{
		id: 'who-we-are',
		title: 'Who we are',
		body: (
			<>
				<p>
					Unicorn Email is run by <Blank>legal name</Blank>, <Blank>address</Blank>. Contact us
					about privacy at <Blank>email</Blank>.
				</p>
				<p>
					Unicorn Email lets people follow brands and receive their promotions in an inbox inside
					the app. It doesn’t use your email inbox, and you can’t send mail through it.
				</p>
			</>
		)
	},
	{
		id: 'what-we-hold',
		title: 'What we hold, and why',
		body: (
			<>
				<div className="overflow-x-auto">
					<table className="w-full min-w-lg text-left">
						<thead>
							<tr className="border-b">
								<th className="py-2 pr-4 font-medium">What</th>
								<th className="py-2 pr-4 font-medium">Why</th>
								<th className="py-2 font-medium">Our basis</th>
							</tr>
						</thead>
						<tbody>
							{holdings.map(([what, why, basis]) => (
								<tr key={what} className="border-b align-top">
									<td className="py-2 pr-4">{what}</td>
									<td className="py-2 pr-4">{why}</td>
									<td className="py-2">{basis}</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
				<p>We don’t sell your data, show advertising or use advertising trackers.</p>
			</>
		)
	},
	{
		id: 'who-can-see-it',
		title: 'Who can see it',
		body: (
			<>
				<ul className="list-disc space-y-1 pl-5">
					<li>
						<strong className="font-medium">Publishers</strong> see totals, such as how many people
						follow them or received a promotion. They don’t see who you are, what you read, or who
						reported them.
					</li>
					<li>
						<strong className="font-medium">Unicorn Email’s admins</strong> can see publishers’
						details, promotions and reports. Reports are shown to them as counts and reasons,
						without who reported.
					</li>
					<li>
						<strong className="font-medium">Anyone</strong> can read a promotion its publisher made
						public on their brand page, with no account. That page doesn’t show who follows the
						brand.
					</li>
					<li>
						<strong className="font-medium">Publisher members</strong> can see each other’s names on
						the work they changed.
					</li>
				</ul>
				<p>
					Images in promotions come from Unicorn Email, so opening one tells no other site that you
					did. If you click a link in a promotion, you go to that site, and its own privacy policy
					applies.
				</p>
			</>
		)
	},
	{
		id: 'services',
		title: 'Services we use',
		body: (
			<>
				<ul className="list-disc space-y-1 pl-5">
					<li>Clerk for accounts and sign-in.</li>
					<li>Convex for the database and stored images.</li>
					<li>Vercel for hosting the app.</li>
					<li>
						Sentry for error reports: what went wrong, the address of the page and the type of
						browser, without your name or email address.
					</li>
				</ul>
				<p>
					<Blank>Their locations, and the safeguards for transfers</Blank>
				</p>
			</>
		)
	},
	{
		id: 'cookies',
		title: 'Cookies',
		body: (
			<p>
				We use the cookies Clerk needs to keep you signed in. We don’t use advertising or analytics
				cookies.
			</p>
		)
	},
	{
		id: 'emails',
		title: 'Emails',
		body: (
			<p>
				Promotions are delivered only inside the app. Nothing a publisher sends goes to your email
				address. Your email address is used for your account, such as signing in.
			</p>
		)
	},
	{
		id: 'your-rights',
		title: 'Your choices and rights',
		body: (
			<ul className="list-disc space-y-1 pl-5">
				<li>Unfollow at any time. New promotions stop straight away.</li>
				<li>Download your data from Account.</li>
				<li>
					Delete your account from Account. If you are the only owner of a publisher, ask us to
					close it or give it a new owner first.
				</li>
				<li>
					<Blank>Other rights where you live, and how to use them</Blank>
				</li>
			</ul>
		)
	},
	{
		id: 'deleting',
		title: 'What happens when you delete your account',
		body: (
			<>
				<p>
					We remove your name, email address, picture and sign-in, your inbox, your memberships, any
					application still waiting, and the notes on your reports. Your follows end.
				</p>
				<p>
					We keep records other people rely on, without your name: that a consent was given or
					revoked, reports you made, and promotions you published. Copies in our backups are gone
					within 7 days.
				</p>
			</>
		)
	},
	{
		id: 'keeping',
		title: 'How long we keep data',
		body: (
			<p>
				We keep your data while you have an account, and remove it as above when you delete it.
				Image uploads that are never finished are deleted after a day.{' '}
				<Blank>Any limits for inactive accounts</Blank>
			</p>
		)
	},
	{
		id: 'security',
		title: 'Security',
		body: (
			<p>
				Promotions are sanitized and shown in a sandbox that can’t run scripts or reach your
				account.
			</p>
		)
	},
	{
		id: 'children',
		title: 'Children',
		body: (
			<p>
				<Blank>Minimum age, and what we do if we learn a child has an account</Blank>
			</p>
		)
	},
	{
		id: 'changes',
		title: 'Changes',
		body: (
			<p>
				We’ll change the date above when this policy changes, and{' '}
				<Blank>how we’ll tell people about big changes</Blank>.
			</p>
		)
	}
];

/** The small print of a section's body, as every option sets it. */
export const bodyClass = 'space-y-3 text-sm leading-relaxed text-muted-foreground';

export function PolicyLink({ children = 'Privacy Policy' }: { children?: React.ReactNode }) {
	return (
		<Link href="#" className="underline underline-offset-2 hover:text-foreground">
			{children}
		</Link>
	);
}

/** A stand-in for Clerk's sign-up card. Each option adds its own consent line. */
export function SignUpCard({
	above,
	below,
	disabled
}: {
	above?: React.ReactNode;
	below?: React.ReactNode;
	disabled?: boolean;
}) {
	return (
		<main className="grid min-h-svh place-items-center p-4">
			<div className="grid w-full max-w-sm gap-4 rounded-xl border bg-card p-6">
				<div className="text-center">
					<h1 className="font-semibold">Create your account</h1>
					<p className="text-sm text-muted-foreground">to continue to Unicorn Email</p>
				</div>
				<Button variant="outline">Continue with Google</Button>
				<div className="grid gap-1.5">
					<Label htmlFor="email">Email address</Label>
					<Input id="email" type="email" defaultValue="sam@example.com" />
				</div>
				{above}
				<Button disabled={disabled}>Continue</Button>
				{below}
			</div>
		</main>
	);
}

/** Switches a design between the policy and where sign-up links to it. */
export function usePolicyView() {
	const [view, setView] = useState<'policy' | 'sign-up'>('policy');
	const picker = (
		<div className="fixed right-4 bottom-4 z-50 rounded-lg border bg-background p-1 shadow-sm">
			<ToggleGroup
				value={[view]}
				onValueChange={(next) => {
					if (next[0] === 'policy' || next[0] === 'sign-up') setView(next[0]);
				}}
				aria-label="Show"
			>
				<ToggleGroupItem value="policy">Policy</ToggleGroupItem>
				<ToggleGroupItem value="sign-up">Sign-up</ToggleGroupItem>
			</ToggleGroup>
		</div>
	);
	return { view, picker };
}
