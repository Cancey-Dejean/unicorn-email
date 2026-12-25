// The guides at `/guides`: short how-tos, written with the exact words of the screens they are
// about. Change a guide with its screen: these are `components/studio/team/team.tsx` and
// `components/team/join-page.tsx`.
import { caseDays, reportsAfterClosing } from '@/convex/lib/reportRouting';
import { roleInfo } from '@/convex/lib/team';

export type Guide = {
	/** Its place in the page's address, `/guides#id`. */
	id: string;
	title: string;
	/** Its tab, short enough for several to fit on a phone. */
	tab: string;
	/** What it's for, in a sentence. */
	about: string;
	/** Who can do it. */
	who: string;
	steps: React.ReactNode[];
	/** Good to know, after the steps. */
	notes: React.ReactNode[];
	/** The studio page it happens on. */
	page: { href: string; label: string };
};

/** A button, tab or field, as it's written on the screen. */
const Ui = ({ children }: { children: React.ReactNode }) => (
	<strong className="font-medium text-foreground">{children}</strong>
);

const team = { href: '/studio/team', label: 'Open Team' };
const whoInvites = 'The brand’s owner and its admins.';

const openTeam = (
	<>
		Open the <Ui>Studio</Ui>. If you’re in more than one brand, choose the right one at the top of
		the sidebar.
	</>
);
const join = (
	<>
		They open the link in the email, sign in or sign up with that same address, and choose{' '}
		<Ui>Join the team</Ui>.
	</>
);
const inviteLasts = (
	<>
		The invite lasts 14 days. Until they join it’s under <Ui>Invited</Ui>, where you can resend it,
		copy its link or withdraw it.
	</>
);

export const guides: Guide[] = [
	{
		id: 'brand-admin',
		title: 'Make someone a brand admin',
		tab: 'Brand admins',
		about: 'An admin helps you run the brand and its team, as well as its promotions.',
		who: whoInvites,
		steps: [
			openTeam,
			<>
				Go to <Ui>Team</Ui>. Under <Ui>Invite someone</Ui>, enter their email address.
			</>,
			<>
				Change the role from <Ui>Designer</Ui> to <Ui>Admin</Ui>, then choose <Ui>Send invite</Ui>.
			</>,
			join
		],
		notes: [
			<>
				Already on the team? Open the role menu beside their name and choose <Ui>Admin</Ui>.
			</>,
			inviteLasts,
			'They’re an admin of this brand only, not of any other.'
		],
		page: team
	},
	{
		id: 'designers',
		title: 'Add a designer to a brand',
		tab: 'Designers',
		about: 'A designer works on the brand’s promotions, but can’t change its team.',
		who: whoInvites,
		steps: [
			openTeam,
			<>
				Go to <Ui>Team</Ui>. Under <Ui>Invite someone</Ui>, enter their email address.
			</>,
			<>
				Leave the role as <Ui>Designer</Ui> and choose <Ui>Send invite</Ui>.
			</>,
			join
		],
		notes: [
			'Designers can publish promotions to your followers, not only prepare them.',
			inviteLasts,
			<>
				To take someone off the team, open the role menu beside their name and choose{' '}
				<Ui>Remove from team</Ui>.
			</>
		],
		page: team
	},
	{
		id: 'moderators',
		title: 'Let someone answer reports',
		tab: 'Moderators',
		about:
			'A moderator answers what readers report about the brand’s promotions, and can make and publish them too.',
		who: whoInvites,
		steps: [
			openTeam,
			<>
				Go to <Ui>Team</Ui>. Open the role menu beside their name and choose <Ui>Moderator</Ui>. If
				they aren’t on the team yet, invite them with that role instead.
			</>,
			<>
				They open <Ui>Moderator</Ui> in the sidebar, which has a dot while reports are waiting. We
				also email them about each new case.
			</>,
			<>
				They put the promotion right if it needs it, say what they did, and choose{' '}
				<Ui>Close the case</Ui>. If it’s not something they can settle, they choose{' '}
				<Ui>Send to Unicorn Email</Ui>.
			</>
		],
		notes: [
			'The owner and admins can answer reports too. Designers don’t see them.',
			`Nobody at the brand sees who reported a promotion or what they wrote: only the reason, how many and the day.`,
			`A case goes to Unicorn Email by itself after ${caseDays} days, or when ${reportsAfterClosing} more readers report the promotion after it was closed.`,
			'Serious reports, such as a scam, go straight to Unicorn Email. So do all reports about a brand that isn’t verified, or a promotion that reached only a few people.'
		],
		page: team
	}
];

/** What each role can do, for the table the guides share. */
export const roles = [
	roleInfo.owner,
	roleInfo.publisher_admin,
	roleInfo.moderator,
	roleInfo.designer
];
