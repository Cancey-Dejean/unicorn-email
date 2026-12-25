// The privacy policy (issue 193), written from what the code does. It is the one copy: a change to
// what the app holds or who sees it changes this too. A blank is a detail still to fill in, and
// docs/privacy-policy.md lists what must be settled before this is in force.

function Blank({ children }: { children: React.ReactNode }) {
	return <mark className="rounded-sm bg-muted px-1 text-foreground">[{children}]</mark>;
}

export const lastUpdated = <Blank>date</Blank>;

const holdings = [
	[
		'Your account: name, email address and picture, and your sign-in details, handled by Clerk',
		'To sign you in',
		'Providing the service'
	],
	[
		'Who you follow: when you agreed, where in the app, when you stopped, and the topics you asked for if you chose only some',
		'To deliver only what you agreed to, and to show that you agreed',
		'Consent'
	],
	[
		'If you turn on notifications: which publishers notify you and how, how often email comes, your time zone, and each browser you allowed',
		'To send the notices you asked for, and only those',
		'Consent'
	],
	[
		'Your inbox: what you received, what you read, favorited, archived or hid, the labels you made and put on promotions, your saved views, and which publishers you muted',
		'To run your inbox',
		'Providing the service'
	],
	[
		'Reports you make: the reason and any note',
		'To review promotions that may break the rules',
		'Legitimate interests'
	],
	[
		'If you apply to publish: your publisher’s name, category, website and what you’ll publish',
		'To review your application',
		'Providing the service'
	],
	[
		'If you publish: your publisher’s details, your role, your templates, images and promotions, and who changed them',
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
					about privacy at <Blank>email</Blank>. <Blank>EU or UK representative, if needed</Blank>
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
							<tr className="border-b text-foreground">
								<th className="py-2 pr-4 font-medium">What</th>
								<th className="py-2 pr-4 font-medium">Why</th>
								<th className="py-2 font-medium">
									Our basis <Blank>confirm</Blank>
								</th>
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
						<strong className="font-medium text-foreground">Publishers</strong> see totals, such as
						how many people follow them, chose a topic or received a promotion. They don’t see who
						you are, what you chose or read, or who reported them. When readers report something the
						publisher can put right, such as a wrong price, the people who answer reports for it see
						the reason, how many reports there were and the day, but not who sent them or any note.
					</li>
					<li>
						<strong className="font-medium text-foreground">
							Unicorn Email’s admins and moderators
						</strong>{' '}
						can see publishers’ details, promotions and reports. Reports are shown to them as
						counts, reasons and notes, without who reported and with any email address or phone
						number in a note taken out.
					</li>
					<li>
						<strong className="font-medium text-foreground">Anyone</strong> can read a promotion its
						publisher made public on their brand page, with no account. That page doesn’t show who
						follows the brand.
					</li>
					<li>
						<strong className="font-medium text-foreground">Publisher members</strong> can see each
						other’s names on the work they changed.
					</li>
				</ul>
				<p>
					<strong className="font-medium text-foreground">Images in promotions</strong> come from
					Unicorn Email, so opening one tells no other site that you did. If you click a link in a
					promotion, you go to that site, and its own privacy policy applies.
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
					<li>
						<strong className="font-medium text-foreground">Clerk</strong> for accounts and sign-in.
					</li>
					<li>
						<strong className="font-medium text-foreground">Convex</strong> for the database and
						stored images.
					</li>
					<li>
						<strong className="font-medium text-foreground">Vercel</strong> for hosting the app.
					</li>
					<li>
						<strong className="font-medium text-foreground">Resend</strong> for the emails we send:
						team invites, and email notifications if you turn them on. Open and click tracking are
						off.
					</li>
					<li>
						Your browser’s push service, such as Google’s for Chrome or Apple’s for Safari, if you
						turn on browser notifications: it carries each notice, encrypted, to your browser.
					</li>
					<li>
						<strong className="font-medium text-foreground">Sentry</strong> for error reports: what
						went wrong, the address of the page and the type of browser, without your name, email
						address or IP address.
					</li>
				</ul>
				<p>
					<Blank>Their locations, and the safeguards for transfers outside your country</Blank>
				</p>
			</>
		)
	},
	{
		id: 'cookies',
		title: 'Cookies',
		body: (
			<>
				<p>
					We use the cookies Clerk needs to keep you signed in. We don’t use advertising or
					analytics cookies, and Sentry sets none.
				</p>
				<p>
					So you can read offline, each device you use keeps a copy of your inbox list and of the
					promotions you open there, the last 200 of them, along with changes you make while offline
					until they’re sent. That copy stays in your browser and only this site can read it. It’s
					wiped when you sign out or delete your account, or when someone else signs in on that
					device, and promotions you can no longer read are dropped from it once you’re back online.
				</p>
			</>
		)
	},
	{
		id: 'emails',
		title: 'Emails',
		body: (
			<p>
				Promotions are delivered only inside the app. Nothing a publisher sends goes to your email
				address. Your email address is used for your account, such as signing in, for team invites,
				and for email notifications if you turn them on, as each promotion arrives or as a digest.
				They only say what arrived, each promotion’s name and publisher; every one has a link to
				turn them off, and turning them off never unfollows anyone. We don’t email the outcome of a
				publisher application; it shows in your account.
			</p>
		)
	},
	{
		id: 'your-rights',
		title: 'Your choices and rights',
		body: (
			<ul className="list-disc space-y-1 pl-5">
				<li>
					<strong className="font-medium text-foreground">Unfollow</strong> at any time. New
					promotions stop straight away. What you already received stays until you archive or hide
					it.
				</li>
				<li>
					<strong className="font-medium text-foreground">Download your data</strong> from Account:
					a file with your profile, who you follow, your inbox with its labels and saved views, and
					your reports.
				</li>
				<li>
					<strong className="font-medium text-foreground">Delete your account</strong> from Account.
					If you are the only owner of a publisher, ask us to close it or give it a new owner first.
				</li>
				<li>
					<Blank>
						Other rights where you live, such as correcting your data or complaining to a regulator,
						and how to use them
					</Blank>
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
					revoked, reports you made, promotions you published, and what you wrote when you answered
					reports about them.
				</p>
				<p>Copies in our backups are gone within 7 days.</p>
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
				<Blank>Any limits for inactive accounts, and for what’s kept after deletion</Blank>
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
