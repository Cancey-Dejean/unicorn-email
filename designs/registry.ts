// Index of design work. Each group is one pass through the design gate in docs/PLAN.md:
// three options grounded in Mobbin research, then the product owner's pick.

export type MobbinRef = { app: string; url: string; taken: string };

export type DesignOption = {
	/** File name without extension, e.g. `option-1` → `designs/<group>/option-1.svelte`. */
	slug: string;
	title: string;
	summary: string;
	chosen?: boolean;
	mobbin: MobbinRef[];
};

export const personas = ['shared', 'subscriber', 'designer', 'admin'] as const;
export type Persona = (typeof personas)[number];

export const personaLabels: Record<Persona, string> = {
	shared: 'Shared',
	subscriber: 'Subscriber',
	designer: 'Designer',
	admin: 'Admin'
};

/**
 * Where a screen group is in the design gate:
 * - `planned`: no designs yet
 * - `draft`: three options built, waiting for the product owner's pick
 * - `reviewed`: pick made and built
 * - `approved`: signed off at the end of the design phase
 */
export const statuses = ['planned', 'draft', 'reviewed', 'approved'] as const;
export type DesignStatus = (typeof statuses)[number];

export const statusLabels: Record<DesignStatus, string> = {
	planned: 'Planned',
	draft: 'Awaiting pick',
	reviewed: 'Reviewed',
	approved: 'Approved'
};

export type DesignGroup = {
	/** Folder name under `designs/`. */
	slug: string;
	title: string;
	/** What the group covers, shown until designs exist. */
	scope: string;
	persona: Persona;
	status: DesignStatus;
	issue: number;
	options: DesignOption[];
};

export const issueUrl = (issue: number) =>
	`https://github.com/Cancey-Dejean/email-mark/issues/${issue}`;

const notionMail: MobbinRef = {
	app: 'Notion Mail',
	url: 'https://mobbin.com/screens/6cbf9d6c-b0d2-4d89-9ee5-57bbd6fec0cf',
	taken: 'Neutral three-region layout, single-line rows, reading pane on the right.'
};
const superhuman: MobbinRef = {
	app: 'Superhuman Mail',
	url: 'https://mobbin.com/screens/e0c1b181-0384-4e82-b424-397a5b7a10f2',
	taken: 'Date-grouped list, sender column ahead of subject, very low chrome.'
};
const givingli: MobbinRef = {
	app: 'Givingli',
	url: 'https://mobbin.com/screens/17d1e6c9-66db-464a-bb1f-19b076c63b76',
	taken: 'Icon navigation, edge-to-edge pane, floating pill controls.'
};

export const groups: DesignGroup[] = [
	{
		slug: '01-overall-direction',
		title: 'Overall direction',
		scope: 'The look and layout of the app as a whole.',
		persona: 'shared',
		status: 'reviewed',
		issue: 12,
		options: [
			{
				slug: 'option-1',
				title: 'Workhorse inbox',
				summary: 'Dense list, full sidebar, reading pane on the right.',
				mobbin: [notionMail, superhuman]
			},
			{
				slug: 'option-2',
				title: 'Editorial feed',
				summary: 'Publisher-first rows with thumbnails and serif headlines.',
				mobbin: [
					{
						app: 'Substack',
						url: 'https://mobbin.com/screens/a73e691c-0ab5-4bfd-b0b6-7e4323728b03',
						taken: 'Slim sidebar, publication-first rows, thumbnail, unread dot, filter tabs.'
					},
					{
						app: 'Hashnode',
						url: 'https://mobbin.com/screens/5bb91bec-6f5a-40ab-a791-353c0c742fe3',
						taken: 'Avatar line above the headline, save action on the row.'
					}
				]
			},
			{
				slug: 'option-3',
				title: 'Showcase inbox',
				summary: 'Dark canvas, image-led cards, promotion as the hero.',
				mobbin: [
					givingli,
					{
						app: 'Matter',
						url: 'https://mobbin.com/screens/2214f7f4-9b62-422f-af70-66977abd72ea',
						taken: 'Image-forward cards with overlaid titles on a dark canvas.'
					}
				]
			},
			{
				slug: 'chosen',
				title: 'Option 1 with the icon sidebar of option 3',
				summary:
					'Workhorse inbox on the shadcn-svelte dashboard-01 shell, sidebar collapsed to icons.',
				chosen: true,
				mobbin: [notionMail, superhuman, { ...givingli, taken: 'Narrow icon navigation.' }]
			}
		]
	},
	{
		slug: '02-inbox',
		title: 'Inbox with folders, list and reading pane',
		scope: 'Folder navigation, message list, reading pane and message actions.',
		persona: 'subscriber',
		status: 'planned',
		issue: 17,
		options: []
	},
	{
		slug: '03-reader',
		title: 'Immersive reader and mobile reading flow',
		scope: 'Full-screen view of a promotion, and the list-to-reader flow on phones.',
		persona: 'subscriber',
		status: 'planned',
		issue: 18,
		options: []
	},
	{
		slug: '04-search-subscriptions',
		title: 'Search, filters, subscriptions and discover',
		scope: 'Finding messages, managing followed publishers and following new ones.',
		persona: 'subscriber',
		status: 'planned',
		issue: 19,
		options: []
	},
	{
		slug: '05-inbox-states',
		title: 'Empty, loading and error states',
		scope:
			'What the inbox, folders, search and reader show when there is nothing or something fails.',
		persona: 'subscriber',
		status: 'planned',
		issue: 20,
		options: []
	},
	{
		slug: '06-studio-lists',
		title: 'Dashboard, templates and promotions lists',
		scope: 'The designer landing page and the lists of templates and promotions by status.',
		persona: 'designer',
		status: 'planned',
		issue: 21,
		options: []
	},
	{
		slug: '07-studio-editor',
		title: 'Code editor with live preview and prepublish checks',
		scope: 'HTML and CSS editing, preview at pane and device widths, and the checks panel.',
		persona: 'designer',
		status: 'planned',
		issue: 22,
		options: []
	},
	{
		slug: '08-studio-publish',
		title: 'Audience, schedule, publish and campaign status',
		scope: 'From a validated draft to a published campaign and its progress.',
		persona: 'designer',
		status: 'planned',
		issue: 23,
		options: []
	},
	{
		slug: '09-admin',
		title: 'Publishers, takedown and audit log',
		scope: 'Approving and suspending publishers, taking down promotions, reviewing the audit log.',
		persona: 'admin',
		status: 'planned',
		issue: 24,
		options: []
	},
	{
		slug: '10-auth-onboarding',
		title: 'Auth and onboarding',
		scope: 'Sign-in and sign-up shells, persona choice and the publisher application.',
		persona: 'shared',
		status: 'planned',
		issue: 25,
		options: []
	}
];
