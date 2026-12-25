// Index of design work. Each group is one pass through the design gate in docs/PLAN.md:
// three options grounded in Mobbin research, then the product owner's pick.

export type MobbinRef = { app: string; url: string; taken: string };

export type DesignOption = {
	/** File name without extension, e.g. `option-1` → `designs/<group>/option-1`. */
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
	`https://github.com/Cancey-Dejean/unicorn-email/issues/${issue}`;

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
		status: 'approved',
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
				summary: 'Workhorse inbox on the shadcn dashboard-01 shell, sidebar collapsed to icons.',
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
		status: 'approved',
		issue: 17,
		options: [
			{
				slug: 'option-1',
				title: 'Compact rows with hover actions',
				summary:
					'One-line rows, star on every row, quick actions on hover, resizable reading pane.',
				mobbin: [
					{
						app: 'Superhuman Mail',
						url: 'https://mobbin.com/screens/8df679bd-12c9-4357-ae31-9782d80ac83f',
						taken: 'One-line rows grouped by date; quick actions replace the date on hover.'
					},
					{
						app: 'Proton',
						url: 'https://mobbin.com/screens/a6838f9e-79d2-427c-bb4a-35e7e932d55c',
						taken: 'Star toggle at the start of every row; filter chips above the list.'
					}
				]
			},
			{
				slug: 'option-2',
				title: 'Two-line cards with folder tabs',
				summary:
					'Narrow column of avatar-led cards, folder tabs above, most width to the promotion.',
				mobbin: [
					{
						app: 'Front',
						url: 'https://mobbin.com/screens/a25fd5f3-a74a-4abc-b5f5-11b38cb684fa',
						taken: 'Narrow column of two-line cards with tabs above, wide open message.'
					},
					{
						app: 'Cloaked',
						url: 'https://mobbin.com/screens/081f50d8-6969-47f6-9483-e94a95c3d3ef',
						taken: 'Avatar-led cards grouped by day, sender and time first, subject below.'
					}
				]
			},
			{
				slug: 'option-3',
				title: 'Table with bulk actions, message in a sheet',
				chosen: true,
				summary:
					'Full-width table with checkboxes and bulk actions; a promotion opens in a side sheet.',
				mobbin: [
					{
						app: 'Pipedrive',
						url: 'https://mobbin.com/screens/ef1079dc-0645-4bab-a9f4-eb26868e75b5',
						taken: 'Full-width mail table with checkboxes and a bulk toolbar with a selected count.'
					},
					{
						app: 'Skiff',
						url: 'https://mobbin.com/screens/1c56a7f4-a30a-4398-9376-73f9b76cff43',
						taken: 'Avatar and verified mark beside the sender, unread dot before the subject.'
					}
				]
			}
		]
	},
	{
		slug: '03-reader',
		title: 'Immersive reader and mobile reading flow',
		scope: 'Full-screen view of a promotion, and the list-to-reader flow on phones.',
		persona: 'subscriber',
		status: 'approved',
		issue: 18,
		options: [
			{
				slug: 'option-1',
				title: 'Top bar reader',
				chosen: true,
				summary: 'Slim bar with back, publisher, actions and paging; promotion fills the rest.',
				mobbin: [
					{
						app: 'Substack',
						url: 'https://mobbin.com/screens/748e369a-1f0e-444f-a010-dd66dafd23bb',
						taken: 'Slim bar: way out on the left, publication, actions and previous / next.'
					},
					{
						app: 'Microsoft Outlook (iOS)',
						url: 'https://mobbin.com/screens/3502aa8b-f0ab-4d42-806a-b4aa94adfee7',
						taken: 'On phones, back at the top and message actions in a bottom bar.'
					}
				]
			},
			{
				slug: 'option-2',
				title: 'Edge to edge with floating controls',
				summary: 'Promotion owns the whole screen; back, actions and paging float above it.',
				mobbin: [
					{
						app: 'Obvious',
						url: 'https://mobbin.com/screens/96f27d01-4ea9-47f4-bc24-559c3ae4e4da',
						taken: 'Full-screen content with a floating pill for previous, position and next.'
					},
					{
						app: 'Notion Mail (iOS)',
						url: 'https://mobbin.com/screens/59484aa7-87e2-4e90-bf30-306960344463',
						taken: 'Circular floating back button; action pills floating at the bottom.'
					},
					{
						app: 'Apple Mail (iOS)',
						url: 'https://mobbin.com/screens/523cc9d8-8627-4ca4-9fc0-8010e11dbfd1',
						taken: 'Floating previous / next pair.'
					}
				]
			},
			{
				slug: 'option-3',
				title: 'Stage with a side rail',
				summary: 'Promotion as a centred page on a quiet canvas, actions in a rail beside it.',
				mobbin: [
					{
						app: 'Mistral AI',
						url: 'https://mobbin.com/screens/bcb01f7b-a499-4958-8b20-db03ff2062c1',
						taken:
							'Centred page on a quiet canvas, close and title top left, tool rail at the right.'
					},
					{
						app: 'Matter',
						url: 'https://mobbin.com/screens/93dc0dbd-a31c-4720-ae35-43112a852628',
						taken: 'Icon-only actions stacked in the margin beside the reading column.'
					}
				]
			}
		]
	},
	{
		slug: '04-search-subscriptions',
		title: 'Search, filters, subscriptions and discover',
		scope: 'Finding messages, managing followed publishers and following new ones.',
		persona: 'subscriber',
		status: 'approved',
		issue: 19,
		options: [
			{
				slug: 'option-1',
				title: 'Filter chips, toggle list, card grid',
				chosen: true,
				summary:
					'Search with removable filter chips; subscriptions as switches; discover as cards with a confirm dialog.',
				mobbin: [
					{
						app: 'Notion Mail',
						url: 'https://mobbin.com/screens/6a74e906-9ac9-49ca-bc5b-a9f614532f3a',
						taken: 'Active filters as removable chips above the list.'
					},
					{
						app: 'Amazon',
						url: 'https://mobbin.com/screens/8039c073-9a1d-467f-87d7-2dfeee9a4754',
						taken: 'Subscriptions as rows with frequency and an on / off switch.'
					},
					{
						app: 'Kit',
						url: 'https://mobbin.com/screens/87858c1b-f700-4c71-b9d3-967410d553a3',
						taken: 'Discover as a grid of cards with avatar, name and description.'
					}
				]
			},
			{
				slug: 'option-2',
				title: 'Command palette, table, featured banners',
				summary:
					'Search in a ⌘K palette; subscriptions as a table with Unfollow; discover as artwork-led cards with consent inline.',
				mobbin: [
					{
						app: 'Vapi',
						url: 'https://mobbin.com/screens/593d7acd-2e16-4365-bcd6-02ce52f48f3b',
						taken: 'Search as a command palette with grouped results.'
					},
					{
						app: 'Proton',
						url: 'https://mobbin.com/screens/cc534947-6feb-48d4-8128-bd982d353602',
						taken: 'Subscriptions as one dense list with how often each sends.'
					},
					{
						app: 'Ghost',
						url: 'https://mobbin.com/screens/4fec3d09-bcaf-430e-8a46-fe488ed2eb51',
						taken: 'Large featured cards led by artwork, audience size below.'
					}
				]
			},
			{
				slug: 'option-3',
				title: 'One publishers hub with profiles',
				summary:
					'One search field with a Promotions / Publishers toggle; following and suggested in one list with a profile beside it.',
				mobbin: [
					{
						app: 'Contra',
						url: 'https://mobbin.com/screens/6f8b6384-bc09-46b6-b106-797bc7d433a0',
						taken: 'One wide search field with a toggle for what is searched.'
					},
					{
						app: 'Front',
						url: 'https://mobbin.com/screens/c6ee2604-e9d3-4109-ab3f-3c1cfbc95a17',
						taken: 'List on the left, detail of the selected item beside it.'
					},
					{
						app: 'Maze',
						url: 'https://mobbin.com/screens/a0e8e7e9-6f03-422f-aaa6-24786af0e4b9',
						taken: 'Preferences grouped under headings with an explanation each.'
					}
				]
			}
		]
	},
	{
		slug: '05-inbox-states',
		title: 'Empty, loading and error states',
		scope:
			'What the inbox, folders, search and reader show when there is nothing or something fails.',
		persona: 'subscriber',
		status: 'approved',
		issue: 20,
		options: [
			{
				slug: 'option-1',
				title: 'Icon, one line, one action',
				summary: 'Every state is a centred icon, title, one line of help and a single button.',
				mobbin: [
					{
						app: 'Instagram',
						url: 'https://mobbin.com/screens/a0e4ba1d-595a-4943-81d4-0e857fb4fa6e',
						taken: 'Centred icon, short title, one line of help, one button.'
					},
					{
						app: 'Skiff',
						url: 'https://mobbin.com/screens/f7e56d77-8f37-4741-8f7b-9fa1b2c0ddf4',
						taken: 'Errors in the same centred layout with a quieter second action.'
					}
				]
			},
			{
				slug: 'option-2',
				title: 'Suggest the next step',
				summary:
					'Each state puts its fix on screen: publishers to follow, filters to remove, a support reference.',
				mobbin: [
					{
						app: 'GoFundMe',
						url: 'https://mobbin.com/screens/90bfbd85-1a4a-44a4-99f3-c3b32ea814d0',
						taken: 'Empty state followed by a suggested list with Follow buttons.'
					},
					{
						app: 'Curater',
						url: 'https://mobbin.com/screens/c35ff1b5-2d0c-4504-ae84-1f954dbae662',
						taken: 'Icon, title and explanation above the suggestions.'
					},
					{
						app: 'PayPal',
						url: 'https://mobbin.com/screens/71044211-2f4a-4b72-a66f-867a5ea94b35',
						taken: 'Errors say it happens sometimes and give a reference to quote.'
					}
				]
			},
			{
				slug: 'option-3',
				title: 'Stay in place',
				summary:
					'Tabs and column headings stay; messages sit where rows would start; errors are a banner.',
				mobbin: [
					{
						app: 'Pin',
						url: 'https://mobbin.com/screens/98cd8c88-3c85-4adc-9135-decb672479c9',
						taken: 'Message top left where content would start, not floating in the centre.'
					},
					{
						app: 'Front',
						url: 'https://mobbin.com/screens/3d94bfd1-8132-4d90-94dc-7b3b05be77bb',
						taken: 'Surrounding tabs and structure stay visible while a pane is empty.'
					},
					{
						app: 'Typeform',
						url: 'https://mobbin.com/screens/5794c9e8-ca65-40a4-b2d3-8ed618245921',
						taken: 'Left-aligned errors with Retry and a second way forward.'
					}
				]
			},
			{
				slug: 'chosen',
				title: 'Option 1, with option 2’s empty inbox',
				summary:
					'Centred icon, title and one action for every state; the empty inbox also suggests publishers to follow.',
				chosen: true,
				mobbin: [
					{
						app: 'Instagram',
						url: 'https://mobbin.com/screens/a0e4ba1d-595a-4943-81d4-0e857fb4fa6e',
						taken: 'Centred icon, short title, one line of help, one button.'
					},
					{
						app: 'Skiff',
						url: 'https://mobbin.com/screens/f7e56d77-8f37-4741-8f7b-9fa1b2c0ddf4',
						taken: 'Errors in the same centred layout with a quieter second action.'
					},
					{
						app: 'GoFundMe',
						url: 'https://mobbin.com/screens/90bfbd85-1a4a-44a4-99f3-c3b32ea814d0',
						taken: 'Empty inbox only: a suggested list with Follow buttons under the message.'
					}
				]
			}
		]
	},
	{
		slug: '06-studio-lists',
		title: 'Dashboard, templates and promotions lists',
		scope: 'The designer landing page and the lists of templates and promotions by status.',
		persona: 'designer',
		status: 'approved',
		issue: 21,
		options: [
			{
				slug: 'option-1',
				title: 'Stat cards and tables',
				summary:
					'The dashboard block: stat cards, then tables with status tabs for promotions and a table of templates.',
				mobbin: [
					{
						app: 'HubSpot',
						url: 'https://mobbin.com/screens/7fe0cf1e-1fce-4f85-91d2-682df359ca83',
						taken: 'Status tabs across the top of the table, search beneath, row actions.'
					},
					{
						app: 'Outseta',
						url: 'https://mobbin.com/screens/804d7517-45f2-4592-b486-b73f3c919817',
						taken: 'Plain table with a status badge column, send time and delivery numbers.'
					}
				]
			},
			{
				slug: 'option-2',
				title: 'Pipeline board and template gallery',
				summary: 'Promotions as a board with one column per status; templates as a thumbnail grid.',
				mobbin: [
					{
						app: 'Strut',
						url: 'https://mobbin.com/screens/7696b0fd-e7eb-490d-9027-85ea7b6d522f',
						taken: 'One column per stage with a count and plain cards.'
					},
					{
						app: 'Buffer',
						url: 'https://mobbin.com/screens/ce57e680-83b0-4808-9a98-10bf5fc89490',
						taken: 'Cards led by a preview of the content.'
					},
					{
						app: 'HoneyBook',
						url: 'https://mobbin.com/screens/6a7d2011-d1bc-4e81-aecb-42bf77c4d34a',
						taken: 'Templates as a thumbnail grid with a menu under each.'
					}
				]
			},
			{
				slug: 'option-3',
				title: 'What needs you, then everything else',
				summary:
					'Lists grouped by urgency with the next step on every row; templates with a large live preview.',
				mobbin: [
					{
						app: 'Customer.io',
						url: 'https://mobbin.com/screens/9961305a-c801-43f8-8917-1f2ce43923a2',
						taken: 'Each row states its next step in words.'
					},
					{
						app: 'Eventbrite',
						url: 'https://mobbin.com/screens/34fb18b7-439b-4329-bab0-a7044bc68fa1',
						taken: 'Short summary strip above rows with thumbnail and status.'
					},
					{
						app: 'Kit',
						url: 'https://mobbin.com/screens/5a10bd07-3ec4-453c-b116-ca44f915d63e',
						taken: 'Large template preview with two clear buttons.'
					}
				]
			},
			{
				slug: 'chosen',
				title: 'Urgency dashboard, promotions table, template gallery',
				summary:
					'Option 3’s dashboard, option 1’s Promotions table and option 2’s Templates gallery.',
				chosen: true,
				mobbin: [
					{
						app: 'Customer.io',
						url: 'https://mobbin.com/screens/9961305a-c801-43f8-8917-1f2ce43923a2',
						taken: 'Dashboard: each row states its next step in words and as a button.'
					},
					{
						app: 'HubSpot',
						url: 'https://mobbin.com/screens/7fe0cf1e-1fce-4f85-91d2-682df359ca83',
						taken: 'Promotions: status tabs with counts over the table, search beside them.'
					},
					{
						app: 'Outseta',
						url: 'https://mobbin.com/screens/804d7517-45f2-4592-b486-b73f3c919817',
						taken: 'Promotions: plain table with a status badge column and delivery numbers.'
					},
					{
						app: 'HoneyBook',
						url: 'https://mobbin.com/screens/6a7d2011-d1bc-4e81-aecb-42bf77c4d34a',
						taken: 'Templates: thumbnail grid with a menu under each.'
					}
				]
			}
		]
	},
	{
		slug: '07-studio-editor',
		title: 'Code editor with live preview and prepublish checks',
		scope: 'HTML and CSS editing, preview at pane and device widths, and the checks panel.',
		persona: 'designer',
		status: 'approved',
		issue: 22,
		options: [
			{
				slug: 'option-1',
				title: 'Side by side, checks in a bottom panel',
				summary:
					'Code and preview split the screen; checks, details and history share a collapsible strip below.',
				mobbin: [
					{
						app: 'Codecademy',
						url: 'https://mobbin.com/screens/e2b573e0-cea5-439f-9c34-33a811e05340',
						taken: 'File tabs above the code on the left, rendered page on the right.'
					},
					{
						app: 'Customer.io',
						url: 'https://mobbin.com/screens/3dee539c-7dd1-454f-a48a-01b54af3ef03',
						taken: 'Last saved beside the name; a control in the bar opens the problems.'
					}
				]
			},
			{
				slug: 'option-2',
				title: 'Code, preview and an inspector',
				summary:
					'Three columns: code, preview, and an always-visible inspector for checks, details and history.',
				mobbin: [
					{
						app: 'AutoSend',
						url: 'https://mobbin.com/screens/d2d09f6f-8c93-4ee3-a969-a77f8733ec50',
						taken: 'Properties column down the right edge beside the content.'
					},
					{
						app: 'Base44',
						url: 'https://mobbin.com/screens/d632edff-b5fd-4be3-ab76-0d5f61721f5b',
						taken: 'Code and preview as two titled panes with their own toolbars.'
					}
				]
			},
			{
				slug: 'option-3',
				title: 'One thing at a time, checks at publish',
				summary:
					'A Code / Split / Preview switch; subject fields above the work area; checks open from the Publish button.',
				mobbin: [
					{
						app: 'Bolt.new',
						url: 'https://mobbin.com/screens/c69383d1-1eab-438b-b9aa-a36dff219c28',
						taken: 'Code / Preview switch instead of permanent panes.'
					},
					{
						app: 'Klaviyo',
						url: 'https://mobbin.com/screens/f7e23172-ac84-4f27-9370-c0631b683457',
						taken: 'Device toggle centred above the preview.'
					},
					{
						app: 'Lovable',
						url: 'https://mobbin.com/screens/ffab5d4d-65c1-420f-befc-05fd2e9bb2de',
						taken: 'Publish opens a small panel with the scan result first.'
					}
				]
			},
			{
				slug: 'option-4',
				title: 'Clean canvas',
				chosen: true,
				summary:
					'One slim bar, the code and a large rounded preview. Subject, preheader and checks live in the Publish panel.',
				mobbin: [
					{
						app: 'Lovable',
						url: 'https://mobbin.com/screens/ffab5d4d-65c1-420f-befc-05fd2e9bb2de',
						taken:
							'One slim bar, a pill of view toggles, a rounded preview canvas, and a Publish panel with the scan result.'
					},
					{
						app: 'Bolt.new',
						url: 'https://mobbin.com/screens/c69383d1-1eab-438b-b9aa-a36dff219c28',
						taken: 'Code and Preview as toggles rather than permanent titled panes.'
					}
				]
			}
		]
	},
	{
		slug: '08-studio-publish',
		title: 'Audience, schedule, publish and campaign status',
		scope: 'From a validated draft to a published campaign and its progress.',
		persona: 'designer',
		status: 'approved',
		issue: 23,
		options: [
			{
				slug: 'option-1',
				title: 'One dialog',
				summary:
					'A single dialog over the editor: when, who, confirm, then status, all in the same place.',
				mobbin: [
					{
						app: 'Klaviyo',
						url: 'https://mobbin.com/screens/48b842e4-bad4-4daf-ab38-9262a5cdaa61',
						taken: 'Schedule or send as one dialog with the two choices as cards.'
					},
					{
						app: 'Eventbrite',
						url: 'https://mobbin.com/screens/c659ef6e-f76b-4dfc-8f07-34b10072b6e8',
						taken: 'A final confirmation stating how many people are about to get it.'
					},
					{
						app: 'Posh',
						url: 'https://mobbin.com/screens/d759b037-9cd4-4846-ac37-8c3e5b739297',
						taken: 'The same surface shows progress and says you may leave.'
					}
				]
			},
			{
				slug: 'option-2',
				title: 'One short page',
				summary:
					'A single column: who gets it, when, one button. A confirmation dialog, then the page becomes the status.',
				mobbin: [
					{
						app: 'Mailchimp',
						url: 'https://mobbin.com/screens/21b6b0ef-7496-4013-ab72-6d7bfea352b5',
						taken: 'One column of plainly-titled sections with the preview beside it.'
					},
					{
						app: 'Customer.io',
						url: 'https://mobbin.com/screens/1bf2ba3d-44c9-4580-b59e-ced6656114ba',
						taken: 'Review reads top to bottom, one fact per section.'
					},
					{
						app: 'Podia',
						url: 'https://mobbin.com/screens/6549a154-7e9b-415f-a86f-caedaa9cb0b2',
						taken: 'After sending, one status card with the count sent.'
					}
				]
			},
			{
				slug: 'option-3',
				title: 'Stay in the editor',
				chosen: true,
				summary:
					'The Publish panel from the editor carries on: when, confirm and status all happen in it.',
				mobbin: [
					{
						app: 'Lovable',
						url: 'https://mobbin.com/screens/ffab5d4d-65c1-420f-befc-05fd2e9bb2de',
						taken: 'Everything about publishing lives in the panel under the Publish button.'
					},
					{
						app: 'Wix',
						url: 'https://mobbin.com/screens/b778c7a8-0471-432c-b25e-8cdf0d10576d',
						taken: 'A short plain message once it is queued.'
					},
					{
						app: 'Podia',
						url: 'https://mobbin.com/screens/6549a154-7e9b-415f-a86f-caedaa9cb0b2',
						taken: 'Sent count shown as x of y beside the status.'
					}
				]
			}
		]
	},
	{
		slug: '09-admin',
		title: 'Publishers, takedown and audit log',
		scope: 'Approving and suspending publishers, taking down promotions, reviewing the audit log.',
		persona: 'admin',
		status: 'approved',
		issue: 24,
		options: [
			{
				slug: 'option-1',
				title: 'Three plain tables',
				summary:
					'Publishers, promotions and the audit log as three bare tables, each row ending in its one action.',
				mobbin: [
					{
						app: 'Clerk',
						url: 'https://mobbin.com/screens/2e057059-0646-43b4-996c-75766cc0fd85',
						taken: 'A bare table of avatar-and-name rows with the control for each row at its end.'
					},
					{
						app: 'Docusign',
						url: 'https://mobbin.com/screens/37a797e3-7d53-4362-9be0-5bc44b245773',
						taken: 'A status badge column and one action button per row.'
					},
					{
						app: 'PlanetScale',
						url: 'https://mobbin.com/screens/8af442b9-2a21-43a6-a2b5-5b2ff3fbc79d',
						taken: 'The audit log as a read-only table of who, a plain sentence, and when.'
					},
					{
						app: 'Lindy',
						url: 'https://mobbin.com/screens/44734cf5-29c5-4667-b1da-a3a3b70bef93',
						taken: 'A destructive dialog that says what happens and asks for a reason from a list.'
					}
				]
			},
			{
				slug: 'option-2',
				title: 'One publisher at a time',
				chosen: true,
				summary:
					'Publishers down the left, waiting ones first; the chosen one beside it with its action, promotions and history. Audit log in a sheet.',
				mobbin: [
					{
						app: 'Reddit',
						url: 'https://mobbin.com/screens/ef1ae11f-e221-43cf-84d4-a723ad7ae8c0',
						taken:
							'A queue on the left and the chosen item beside it, with Approve at the top of the item.'
					},
					{
						app: 'Stripe',
						url: 'https://mobbin.com/screens/5423e185-8374-4b6c-a4a0-2d3ae9adc1d0',
						taken: 'A quiet list of one-line rows under small headings, details on the right.'
					},
					{
						app: 'Reddit',
						url: 'https://mobbin.com/screens/eea4f845-25fa-4742-a7b8-a17679e18719',
						taken:
							'Removal asks for a reason from a list plus a note, and says the reason is logged.'
					}
				]
			},
			{
				slug: 'option-3',
				title: 'The log is the page',
				summary:
					'One centred column: who is waiting, then the audit log by day. Anything else is found by name in a palette.',
				mobbin: [
					{
						app: 'Toggl Track',
						url: 'https://mobbin.com/screens/2deef352-1f6b-4757-a4c9-dcce106b0e6a',
						taken: 'The audit log grouped under day headings: author, event, time.'
					},
					{
						app: '7shifts',
						url: 'https://mobbin.com/screens/8b845427-b403-4eb7-87c9-aa771a00d378',
						taken: 'Each event as one sentence with the person first, in a single roomy column.'
					},
					{
						app: 'Vapi',
						url: 'https://mobbin.com/screens/593d7acd-2e16-4365-bcd6-02ce52f48f3b',
						taken: 'A command palette with grouped results as the way to reach anything.'
					},
					{
						app: 'Fresha',
						url: 'https://mobbin.com/screens/849061eb-251c-49f8-99bc-7f4e6dda03d6',
						taken:
							'The confirmation lists what will stop, then requires a reason before the button.'
					}
				]
			}
		]
	},
	{
		slug: '10-auth-onboarding',
		title: 'Auth and onboarding',
		scope: 'Sign-in and sign-up shells, persona choice and the publisher application.',
		persona: 'shared',
		status: 'approved',
		issue: 25,
		options: [
			{
				slug: 'option-1',
				title: 'Centred and bare',
				summary:
					'One narrow centred column on a plain page for sign-in, the persona choice and the application.',
				mobbin: [
					{
						app: 'ElevenLabs',
						url: 'https://mobbin.com/screens/454f212d-aaac-4307-b45e-df8ca4eb6248',
						taken: 'The name at the top of an empty page and the form alone in the middle.'
					},
					{
						app: 'Perplexity',
						url: 'https://mobbin.com/screens/be77de08-7011-42a4-914f-00a1368ec9c5',
						taken: 'The usage question as stacked rows: icon, title and one line.'
					},
					{
						app: 'Cake Equity',
						url: 'https://mobbin.com/screens/e204e355-3374-4e66-92dc-cb3fc99af132',
						taken: 'A short single-column form under a plain centred heading.'
					}
				]
			},
			{
				slug: 'option-2',
				title: 'Split, with a promotion beside it',
				summary:
					'The form in the left half and a real promotion in the right; the right half becomes "how it works" when applying.',
				mobbin: [
					{
						app: 'Clay',
						url: 'https://mobbin.com/screens/c8a7c270-676e-4cbd-9fb8-3e96a01022f5',
						taken: 'Name top left, form in the left half, the product itself in the right half.'
					},
					{
						app: 'fal',
						url: 'https://mobbin.com/screens/6b2cc39b-b142-4589-b277-1583b445f8f1',
						taken: 'The same split carries on into the usage question, as two cards.'
					},
					{
						app: 'Wix',
						url: 'https://mobbin.com/screens/36826f7f-bb98-4373-a099-255e01825973',
						taken: 'A short numbered "how it works" beside the application form.'
					}
				]
			},
			{
				slug: 'option-3',
				title: 'One card on a quiet canvas',
				chosen: true,
				summary:
					'A muted page with one card in the middle; onboarding stays in that card with a two-step marker.',
				mobbin: [
					{
						app: 'Visual Electric',
						url: 'https://mobbin.com/screens/0dec82db-ab7f-4b50-b93e-ad24079f09ff',
						taken: 'A tinted page with the name above a single card.'
					},
					{
						app: 'Descript',
						url: 'https://mobbin.com/screens/e36ff833-6f54-4fe6-8bb7-079993327eae',
						taken: 'The usage choices as cards side by side, icon above the title.'
					},
					{
						app: 'Grammarly',
						url: 'https://mobbin.com/screens/965e4e5e-731a-4408-9e18-9ff0df5ae986',
						taken: '"Step 1 of 2" with a small bar.'
					}
				]
			}
		]
	},
	{
		slug: '11-studio-assets',
		title: 'Assets: uploaded images',
		scope: 'Where a designer uploads, finds, copies and deletes the images promotions use.',
		persona: 'designer',
		status: 'reviewed',
		issue: 46,
		options: [
			{
				slug: 'option-1',
				title: 'Gallery',
				summary:
					'The Assets page as a grid of the images, like the Templates gallery; uploads join the front of the grid with their progress.',
				mobbin: [
					{
						app: 'Customer.io',
						url: 'https://mobbin.com/screens/f8a82b31-ca38-43a9-8322-3613a8cf0a65',
						taken:
							'A grid of image cards with the name and size under each, Upload at the top right.'
					},
					{
						app: 'Squarespace',
						url: 'https://mobbin.com/screens/21d22a54-ab22-4f51-ab9c-a72e59c4f8f2',
						taken: 'The "…" menu on each image holding the less common actions, Delete last.'
					},
					{
						app: 'Whop',
						url: 'https://mobbin.com/screens/80459def-95d4-4909-9e7b-8d47d7807147',
						taken: 'Each uploading file shown with its own progress.'
					}
				]
			},
			{
				slug: 'option-2',
				title: 'Table',
				summary:
					'The Assets page as a table with search, like Promotions; Copy <img> on every row, uploads in a corner panel.',
				mobbin: [
					{
						app: 'Klaviyo',
						url: 'https://mobbin.com/screens/98251bcc-6a0d-4585-8ac8-7a3f081f9c13',
						taken:
							'One row per image with a small thumbnail, size and type columns, search, Upload.'
					},
					{
						app: 'Mailchimp',
						url: 'https://mobbin.com/screens/1080d4ea-52b4-478e-941f-9e021a06f695',
						taken: 'The date and size under the name, newest first.'
					},
					{
						app: 'Proton Drive',
						url: 'https://mobbin.com/screens/12f6528d-e78a-4540-9087-784c0baa9172',
						taken: 'A panel in the corner listing files as they upload, out of the table’s way.'
					}
				]
			},
			{
				slug: 'option-3',
				title: 'Images in the editor',
				summary:
					'An Images button in the editor opens a side panel with a drop zone and the images; Insert puts an <img> at the cursor.',
				mobbin: [
					{
						app: 'HubSpot',
						url: 'https://mobbin.com/screens/e317e224-c24c-4532-8da1-68ea4d7536e2',
						taken:
							'A "Select image" panel over the email editor, recent images first, Upload at the foot.'
					},
					{
						app: 'AutoSend',
						url: 'https://mobbin.com/screens/b633c06d-dc0b-44a6-9e8d-f0e464a967d2',
						taken:
							'A drop zone above the image library with the formats and size limit, in a code-first email editor.'
					},
					{
						app: 'Churnkey',
						url: 'https://mobbin.com/screens/78e86280-2720-49ca-84e3-b0b079ce796b',
						taken: 'The drop zone with a progress bar under it while the file uploads.'
					}
				]
			},
			{
				slug: 'chosen',
				title: 'Gallery and table as two views, and the Images panel in the editor',
				summary:
					'One Assets page with option 1’s gallery and option 2’s table behind a view toggle, plus option 3’s Images panel in the editor.',
				chosen: true,
				mobbin: [
					{
						app: 'Customer.io',
						url: 'https://mobbin.com/screens/f8a82b31-ca38-43a9-8322-3613a8cf0a65',
						taken: 'The image grid, and grid and list as two views behind small toggles.'
					},
					{
						app: 'Klaviyo',
						url: 'https://mobbin.com/screens/98251bcc-6a0d-4585-8ac8-7a3f081f9c13',
						taken: 'The table view: a small thumbnail, size and type, search, Upload.'
					},
					{
						app: 'HubSpot',
						url: 'https://mobbin.com/screens/e317e224-c24c-4532-8da1-68ea4d7536e2',
						taken: 'An image panel over the email editor for picking and uploading.'
					}
				]
			}
		]
	},
	{
		slug: '12-public-brands',
		title: 'Public brands',
		scope:
			'The Brands directory and a brand’s page for anyone, signed in or not, one email by link, and choosing who can see a promotion in the studio.',
		persona: 'shared',
		status: 'reviewed',
		issue: 161,
		options: [
			{
				slug: 'option-1',
				title: 'A list, then the brand like an inbox',
				summary:
					'Brands as plain rows ending in Follow; a brand opens like the inbox, its emails down the left and the chosen one in the reading pane. Studio: two radio choices.',
				mobbin: [
					{
						app: 'Record Club',
						url: 'https://mobbin.com/screens/b1f25329-c946-472e-97c9-7821665104c0',
						taken:
							'A centred list of avatar-and-name rows with a short line under each and Follow at the end.'
					},
					{
						app: 'WhatsApp',
						url: 'https://mobbin.com/screens/ee96648f-f0c6-4623-8049-64c699b5e547',
						taken: 'The list of channels on the left and what you picked filling the right.'
					},
					{
						app: 'Matter',
						url: 'https://mobbin.com/screens/026a6d38-6e0a-47d0-bb40-e174715d67bb',
						taken:
							'The profile as a large avatar, the name and Follow above that source’s list of posts.'
					},
					{
						app: 'Basecamp',
						url: 'https://mobbin.com/screens/47bc6978-7b08-4431-b3b7-521fc26d9438',
						taken: '“Who can see this?” as two plain choices, each saying who it reaches.'
					}
				]
			},
			{
				slug: 'option-2',
				title: 'A storefront of their emails',
				summary:
					'Brands as cards led by a miniature of the latest email; a brand is a gallery of email miniatures, each opening large in a dialog; a shared link opens a page of its own. Studio: one select.',
				mobbin: [
					{
						app: 'Canva',
						url: 'https://mobbin.com/screens/ca0799af-5e59-482b-83f4-642271f58a63',
						taken:
							'Creator cards led by a picture of their work, the avatar overlapping it, Follow under.'
					},
					{
						app: 'Kit',
						url: 'https://mobbin.com/screens/bc0367fa-f5ec-47af-8f19-172a4ab4bfe6',
						taken: 'A directory of creators as a card grid with filters above it.'
					},
					{
						app: 'Dribbble',
						url: 'https://mobbin.com/screens/7395c153-1745-4a68-9a8c-2ea2b38e15a4',
						taken:
							'A profile header with the name, a line about them and Follow, their work as a grid below.'
					},
					{
						app: 'Squarespace',
						url: 'https://mobbin.com/screens/4b685ff1-ec9c-47fb-8479-8cd1a212b279',
						taken: 'Emails shown as tall miniatures in a grid, the name under each.'
					},
					{
						app: 'beehiiv',
						url: 'https://mobbin.com/screens/a1ef764f-2406-4a18-870f-5a0b7d7a0e2b',
						taken: 'One email read large in a dialog over the page.'
					},
					{
						app: 'Replit',
						url: 'https://mobbin.com/screens/876efe26-6482-4e4e-af8c-61cac871a8b9',
						taken: '“Who can access” as one select that names the audience and says what it means.'
					}
				]
			},
			{
				slug: 'option-3',
				title: 'The latest emails first',
				summary:
					'Brands leads with a row of brands to follow and a feed of every brand’s latest public emails by month; a brand is a dated list opening in place; a shared link is a reading page. Studio: one switch.',
				mobbin: [
					{
						app: 'Telescope',
						url: 'https://mobbin.com/screens/3e78595c-5b7f-4982-b8e0-36b53b977952',
						taken: 'A short row of people to subscribe to, each with a name, a line and one button.'
					},
					{
						app: 'Substack',
						url: 'https://mobbin.com/screens/b9d8ba56-a6af-49a0-bb86-9f267ee5674c',
						taken:
							'A feed of posts across publications, the source above each title and a picture beside it.'
					},
					{
						app: 'Canny',
						url: 'https://mobbin.com/screens/7cde0c8b-5a1f-447e-ad5c-4fe0fef9f807',
						taken:
							'Entries down a page with the date in its own column and each entry opening in place.'
					},
					{
						app: 'Plane',
						url: 'https://mobbin.com/screens/f6e00ee6-635c-41d4-b762-1876fc7ec11f',
						taken:
							'Publishing to the web as one switch, with a line saying anyone with the link can see it.'
					}
				]
			},
			{
				slug: 'chosen',
				title: 'Option 1 with search',
				summary:
					'Option 1 as built, with a search field above the categories on Brands that finds brands by name, description or category.',
				chosen: true,
				mobbin: [
					{
						app: 'Record Club',
						url: 'https://mobbin.com/screens/b1f25329-c946-472e-97c9-7821665104c0',
						taken: 'The list of brands as plain rows with Follow at the end.'
					},
					{
						app: 'Matter',
						url: 'https://mobbin.com/screens/026a6d38-6e0a-47d0-bb40-e174715d67bb',
						taken: 'The brand’s profile above its list of emails, read beside it.'
					},
					{
						app: 'Basecamp',
						url: 'https://mobbin.com/screens/47bc6978-7b08-4431-b3b7-521fc26d9438',
						taken: '“Who can see it?” as two plain choices in the studio.'
					}
				]
			}
		]
	},
	{
		slug: '13-account-data',
		title: 'Account and your data',
		scope:
			'The Account item in the user menu: downloading your data, deleting your account, and what an only owner of a publisher sees instead.',
		persona: 'shared',
		status: 'reviewed',
		issue: 57,
		options: [
			{
				slug: 'option-1',
				title: 'One Account page',
				chosen: true,
				summary:
					'A short page in the sidebar shell with two plain rows, each ending in its action. Delete asks in a dialog, with DELETE to type.',
				mobbin: [
					{
						app: 'Grok',
						url: 'https://mobbin.com/screens/f8336774-2fae-41e1-a33f-3d952433b1fc',
						taken:
							'Your data as plain rows, a title and a line on the left and one button on the right.'
					},
					{
						app: 'Greptile',
						url: 'https://mobbin.com/screens/9ff8bdbd-7405-45cc-967c-be2ebe409d19',
						taken:
							'A small dialog that says what is lost and asks for DELETE before the button works.'
					},
					{
						app: 'Twenty',
						url: 'https://mobbin.com/screens/8d785b0e-e683-4b58-b5ed-cbe0ceac1d14',
						taken: 'The deletion dialog naming exactly what will go.'
					}
				]
			},
			{
				slug: 'option-2',
				title: 'A dialog over the inbox',
				summary:
					'Account opens a dialog over wherever you are, with no new page. Download lists what the file holds; Delete replaces the dialog’s content.',
				mobbin: [
					{
						app: 'Claude',
						url: 'https://mobbin.com/screens/bbabc6b5-8534-45d8-bdca-a19c9aa6863c',
						taken: 'The export dialog listing what the file will include, row by row.'
					},
					{
						app: 'Sana',
						url: 'https://mobbin.com/screens/ccf9c61e-23ab-4baf-87f2-d71d148e8dc4',
						taken:
							'Account settings in a dialog over the app, export and delete as separate blocks.'
					},
					{
						app: 'StackAI',
						url: 'https://mobbin.com/screens/70497520-f973-4cc8-904d-2e84d47b36f8',
						taken: 'Typing a phrase in a small panel before the red button works.'
					}
				]
			},
			{
				slug: 'option-3',
				title: 'Deleting gets its own page',
				summary:
					'Account is two cards. Delete leads to a calm page of its own: what to expect, a nudge to download first, and a box to tick.',
				mobbin: [
					{
						app: 'The New York Times',
						url: 'https://mobbin.com/screens/52105797-62bf-4d3b-8a65-a2266dabae4a',
						taken: 'A calm full page, What to expect, and a checkbox instead of a word to type.'
					},
					{
						app: 'Cloudflare',
						url: 'https://mobbin.com/screens/b84e5130-6386-4d7a-98c9-7bd738bc6456',
						taken: 'Action required at the top, saying what must be resolved before you can delete.'
					},
					{
						app: 'Hume AI',
						url: 'https://mobbin.com/screens/61210660-ab2a-4e4f-950f-654580852d72',
						taken: 'Account settings as cards, Delete account in the last one.'
					},
					{
						app: 'Dribbble',
						url: 'https://mobbin.com/screens/ae21fb54-cd71-48f1-993e-729f93287cb4',
						taken: 'Explaining in a sentence what the download holds, right above its button.'
					}
				]
			}
		]
	},
	{
		slug: '14-privacy-policy',
		title: 'Privacy policy',
		scope:
			'The public privacy policy page, and how sign-up links to it. All three show the same draft text, with blanks for what the owner still has to fill in. The control at the bottom right switches to the sign-up card.',
		persona: 'shared',
		status: 'reviewed',
		issue: 193,
		options: [
			{
				slug: 'option-1',
				title: 'One plain document',
				summary:
					'One reading column with a list of what is inside and every section open. Sign-up says in a line that continuing accepts it.',
				mobbin: [
					{
						app: 'Product Hunt',
						url: 'https://mobbin.com/screens/c319e421-72e6-4a45-aedd-c78bf386d44a',
						taken: 'The title and date at the top, then a list of what the policy covers.'
					},
					{
						app: 'Perplexity',
						url: 'https://mobbin.com/screens/b6a26aec-5adf-420b-8147-0680c9a31e47',
						taken: 'One narrow column of plain headings and short paragraphs.'
					},
					{
						app: 'Dropbox Dash',
						url: 'https://mobbin.com/screens/1395a5fa-546e-4eae-acec-152c9866722e',
						taken: 'A line above the sign-up button, linking the policy, with no checkbox.'
					}
				]
			},
			{
				slug: 'option-2',
				title: 'Contents beside the text',
				chosen: true,
				summary:
					'A contents list stays beside the text on a wide screen. Sign-up has the line below the button, and a quiet footer link.',
				mobbin: [
					{
						app: 'Devin',
						url: 'https://mobbin.com/screens/c3936cdb-13b2-4b54-b2a2-c7ccf723dd1b',
						taken:
							'A list of sections down the left of a long document, with the current one marked.'
					},
					{
						app: 'The New York Times',
						url: 'https://mobbin.com/screens/15672867-8ff4-42bb-a3f4-1fdeacf78708',
						taken: 'A short plain list on the left, the heading and text on the right.'
					},
					{
						app: 'Workable',
						url: 'https://mobbin.com/screens/d9f5a690-d4fe-48c8-b7fb-7e9ef42660d8',
						taken: 'A line under the sign-up form, and Privacy policy in a footer below the card.'
					}
				]
			},
			{
				slug: 'option-3',
				title: 'The short version first',
				summary:
					'Four plain cards with the main points, then each section opens on its own. Sign-up asks for a tick.',
				mobbin: [
					{
						app: 'Uniswap',
						url: 'https://mobbin.com/screens/9fa03c8b-bcbb-4106-8927-bea5e0440c31',
						taken: 'Short cards, each saying in a sentence or two what happens with your data.'
					},
					{
						app: 'GetYourGuide',
						url: 'https://mobbin.com/screens/1261aff1-3d66-43d9-b3b0-46c22631b788',
						taken: 'A list of plain rows that each open in place.'
					},
					{
						app: 'Basecamp',
						url: 'https://mobbin.com/screens/eb9b2478-3cda-4f70-8684-32cdaadb9ef1',
						taken: 'A checkbox on the sign-up form, linking the policy.'
					}
				]
			}
		]
	},
	{
		slug: '15-moderation',
		title: 'Moderation queue',
		scope:
			'One admin queue for sends held from publishers who aren’t verified, reported promotions and promotions the prepublish checks flagged, with Approve, Reject and Verify.',
		persona: 'admin',
		status: 'reviewed',
		issue: 64,
		options: [
			{
				slug: 'option-1',
				title: 'Tabs over one table',
				summary:
					'One table, with tabs and counts for why each item is here; Approve and Reject end every row, and a row opens the promotion in a side sheet.',
				mobbin: [
					{
						app: 'Circle',
						url: 'https://mobbin.com/screens/6c0687e1-5bf7-47b8-8e01-1d7a57f99b89',
						taken: 'A Moderation page with tabs and counts, and a plain table of flagged content.'
					},
					{
						app: 'Google Workspace',
						url: 'https://mobbin.com/screens/a3f540cf-f18d-457f-86c4-05c256f43c27',
						taken:
							'One line saying what the queue holds and that held messages reach no one until acted on.'
					},
					{
						app: 'Deel',
						url: 'https://mobbin.com/screens/b6d82ee0-8694-4f55-a1d5-9f0964c8b13c',
						taken: '“Action required” rows ending in an approve and a deny control.'
					}
				]
			},
			{
				slug: 'option-2',
				title: 'A feed of cards',
				summary:
					'One column of cards, filtered by chips; each says why it’s here, can show the promotion in place, and ends in its decisions.',
				mobbin: [
					{
						app: 'Reddit',
						url: 'https://mobbin.com/screens/c20fd251-fbfe-471b-b3a4-c0175cf1ada4',
						taken:
							'The mod queue as cards, each with its flag beside the title and Approve and Remove in a row beneath.'
					},
					{
						app: 'X',
						url: 'https://mobbin.com/screens/fc37ca5f-ac9f-4bf8-9065-76437e630847',
						taken: 'The post itself inside the card, with the rule it broke on a line under it.'
					},
					{
						app: '7shifts',
						url: 'https://mobbin.com/screens/cc7d3fa8-66ee-45cb-9332-e7e557975c70',
						taken: 'Pending requests as a short list where each line ends in Approve and Decline.'
					}
				]
			},
			{
				slug: 'option-3',
				title: 'One at a time',
				chosen: true,
				summary:
					'The promotion fills the page with a panel beside it saying why it’s here; deciding moves on to the next, Skip leaves it for later.',
				mobbin: [
					{
						app: 'Wix',
						url: 'https://mobbin.com/screens/2304336e-a523-460e-9f8a-2d5ed586144b',
						taken:
							'Review the content itself, with when it would go out, then Approve or Dismiss beside it.'
					},
					{
						app: 'Whop',
						url: 'https://mobbin.com/screens/88f31e08-8b43-4cf7-b26f-6d73d6a73dc1',
						taken: 'One request at a time with two equal, plainly worded decisions.'
					},
					{
						app: 'Buffer',
						url: 'https://mobbin.com/screens/e1a5b7cb-1f3b-4c3b-8930-feee1c348ec5',
						taken: 'A review step that says up front how many items need a look.'
					}
				]
			}
		]
	},
	{
		slug: '16-publisher-verification',
		title: 'Publisher verification',
		scope:
			'A publisher asks to be verified by proving they own their website (a DNS TXT record or a meta tag); an admin approves it in the moderation queue; readers see a verified mark. Each option switches between the publisher’s, the admin’s and the reader’s view.',
		persona: 'designer',
		status: 'reviewed',
		issue: 65,
		options: [
			{
				slug: 'option-1',
				title: 'One settings page',
				summary:
					'A Verification page in the studio’s settings: the website, its status, the record with Copy, and Check now. Readers get a mark with a tooltip.',
				mobbin: [
					{
						app: 'Grok',
						url: 'https://mobbin.com/screens/68e05949-06ff-43d9-aa74-51ede25936d4',
						taken:
							'One domain on its own page, a Pending badge beside it, and the TXT value with Copy.'
					},
					{
						app: 'Resend',
						url: 'https://mobbin.com/screens/ee71c976-8c06-4610-b736-afbb27829f87',
						taken: 'A status under the domain’s name and one button to check the records again.'
					},
					{
						app: 'Upwork',
						url: 'https://mobbin.com/screens/ebb17436-355e-49f0-91c9-cc4a6c4d96ee',
						taken: '“Your status” said plainly, with what verifying gets you above the button.'
					}
				]
			},
			{
				slug: 'option-2',
				title: 'Three steps',
				chosen: true,
				summary:
					'Three numbered steps that each say whether they’re done: your website, prove it’s yours, Unicorn Email reviews it. Readers see the mark and the word Verified.',
				mobbin: [
					{
						app: 'Outseta',
						url: 'https://mobbin.com/screens/18bd2af6-3823-4b98-aa54-80ba10af9e15',
						taken:
							'Numbered steps, each with its status on the right, and Verify at the end of the last.'
					},
					{
						app: 'folk',
						url: 'https://mobbin.com/screens/53d5ca64-47e3-4745-b549-cd0be5477aca',
						taken: 'A step that turns to Verified, with a line on what you can do now.'
					},
					{
						app: 'Tripadvisor',
						url: 'https://mobbin.com/screens/fa704337-299a-444d-add7-d158fd9a4b61',
						taken: 'Two ways to prove it, side by side, with what each needs.'
					}
				]
			},
			{
				slug: 'option-3',
				title: 'Asked where you work',
				summary:
					'A Get verified card on the studio’s dashboard opens a dialog with the record and an “I’ve added it” box. Readers can select the mark for a short About card.',
				mobbin: [
					{
						app: 'Base',
						url: 'https://mobbin.com/screens/4a6c1935-667c-452b-8a9e-bc704dbd72f3',
						taken: '“Get verified” introduced by what it gets you, before any steps.'
					},
					{
						app: 'Google Workspace',
						url: 'https://mobbin.com/screens/f238c4b7-1fe5-47a3-9b33-7ec625531ada',
						taken: 'The code to paste, then a box to tick once it’s added, before Confirm.'
					},
					{
						app: 'Instagram',
						url: 'https://mobbin.com/screens/7a5b6194-7755-4c77-9739-02fc22103273',
						taken:
							'The badge beside a name opening “About this account”, saying what verified means.'
					}
				]
			}
		]
	},
	{
		slug: '17-admin-users',
		title: 'Admin users and audit log',
		scope:
			'Finding a user and reading what they belong to and do (read only), and the audit log with filters and a CSV export.',
		persona: 'admin',
		status: 'reviewed',
		issue: 65,
		options: [
			{
				slug: 'option-1',
				title: 'Two tables',
				summary:
					'Users and Audit log as two plain tables. Users is searched and opens a side sheet; the log has a menu per filter and Export CSV.',
				mobbin: [
					{
						app: 'Supabase',
						url: 'https://mobbin.com/screens/0cb2b22a-4a91-4251-a2eb-ca8b23c82071',
						taken: 'A users table searched by email, with the chosen user in a panel on the right.'
					},
					{
						app: 'Vanta',
						url: 'https://mobbin.com/screens/41659ab7-5710-4abf-91ca-c6bf482c9b0b',
						taken:
							'An event log with one dropdown per filter, a date range and Export CSV beside them.'
					},
					{
						app: 'Productboard',
						url: 'https://mobbin.com/screens/eee7005c-5aaf-4816-b7c8-1f5f6e5d64de',
						taken: 'A quiet table of name and email rows, opening into a side sheet.'
					}
				]
			},
			{
				slug: 'option-2',
				title: 'Beside each other',
				chosen: true,
				summary:
					'The Publishers layout (design 09): users down the left, the chosen one beside them with their history. The audit log stays in a sheet, with toggles and Export.',
				mobbin: [
					{
						app: 'Canny',
						url: 'https://mobbin.com/screens/b0cc42bd-8c76-470d-ab23-7cdf0d36f195',
						taken: 'A searchable list of people beside the chosen one’s details.'
					},
					{
						app: 'Zoho CRM',
						url: 'https://mobbin.com/screens/072d6a70-598d-4195-97ed-c6c8b84d4be6',
						taken:
							'Users on the left, the chosen user’s details on the right, an Admin badge by the name.'
					},
					{
						app: 'Front',
						url: 'https://mobbin.com/screens/0c2efddc-d2d9-4a17-b589-34523d08e1d8',
						taken: 'An audit log with filters in a row above it and Export beside them.'
					}
				]
			},
			{
				slug: 'option-3',
				title: 'Search first',
				summary:
					'One Activity page: find a user at the top, the log below as sentences, filtered by chips added with Add filter, and Download.',
				mobbin: [
					{
						app: 'PlanetScale',
						url: 'https://mobbin.com/screens/d7448333-6400-49dd-b11f-e48e4e229200',
						taken: 'Add filter opening a small menu of what to filter by, one at a time.'
					},
					{
						app: 'Klaviyo',
						url: 'https://mobbin.com/screens/1f44450b-8a6f-4d19-83e8-24addf2ca0e8',
						taken: 'A search box first, then filter chips, each clearable in place.'
					},
					{
						app: 'Customer.io',
						url: 'https://mobbin.com/screens/decad923-b3e9-4e22-8166-7b20e6c22140',
						taken: 'Each event as one sentence naming who did what, with the time at the end.'
					}
				]
			}
		]
	},
	{
		slug: '18-appeals',
		title: 'Notices and appeals',
		scope:
			'A publisher sees why a promotion was taken down or they were suspended, and can appeal it once; an admin upholds the decision with a reply, or reverses it, from the moderation queue. Each option switches between the publisher’s view and the admin’s.',
		persona: 'designer',
		status: 'reviewed',
		issue: 66,
		options: [
			{
				slug: 'option-1',
				title: 'On the thing itself',
				summary:
					'A banner over the studio, and the taken-down promotion’s row, open one dialog with the reason, what it means and Appeal; the appeal’s progress shows in the same dialog.',
				mobbin: [
					{
						app: 'TikTok',
						url: 'https://mobbin.com/screens/50fc627d-79ca-4b2b-810a-9b5cc9423a91',
						taken:
							'A banner over the studio opening a dialog with the item, the reason, and Appeal.'
					},
					{
						app: 'TikTok',
						url: 'https://mobbin.com/screens/52ceb8ef-8046-4211-8e94-a33cd1aed69b',
						taken: 'The same dialog turning into “Appeal received”, the reason kept beside it.'
					},
					{
						app: 'Stripe',
						url: 'https://mobbin.com/screens/b24bf79e-1acc-4d99-9f38-b81aa68daaf8',
						taken: 'What happened and what to do now, said plainly, with the review’s progress.'
					}
				]
			},
			{
				slug: 'option-2',
				title: 'Your standing',
				chosen: true,
				summary:
					'A Standing page in the studio: whether you can publish, every action admins have taken, and appeals in their own tab. A row opens in place with the reason and the appeal.',
				mobbin: [
					{
						app: 'Upwork',
						url: 'https://mobbin.com/screens/4a11dba0-b37b-4a99-91bf-a00f5d7bb103',
						taken:
							'Platform access and account standing side by side, above an enforcement history with violations and appeals as two tabs.'
					},
					{
						app: 'Threads',
						url: 'https://mobbin.com/screens/ed92efa2-20ab-4826-92ec-098e576584e0',
						taken: '“Actions we’ve taken” as plain rows in the account’s own settings.'
					},
					{
						app: 'Stripe',
						url: 'https://mobbin.com/screens/b24bf79e-1acc-4d99-9f38-b81aa68daaf8',
						taken: 'What happened and what to do now, with the review’s steps beside it.'
					}
				]
			},
			{
				slug: 'option-3',
				title: 'Notices',
				summary:
					'A bell in the studio’s header collects notices from Unicorn Email; each opens as a page with the reason, a timeline of what happened since, and the appeal.',
				mobbin: [
					{
						app: 'Contra',
						url: 'https://mobbin.com/screens/ea5ec766-95eb-44d1-82f6-540764e47b74',
						taken:
							'Decisions about your work arriving as notifications, unread marked, each linking to the thing.'
					},
					{
						app: 'Hashnode',
						url: 'https://mobbin.com/screens/751b5d77-fd9b-4e62-8145-9c14932a17eb',
						taken: 'One plain list of notices, a sentence each and when.'
					},
					{
						app: 'Hashnode',
						url: 'https://mobbin.com/screens/29c5d0e4-816c-44ae-b0fd-790482eb2bf2',
						taken: 'A calm form page: a message box, Submit, and how long a reply takes.'
					}
				]
			}
		]
	},
	{
		slug: '19-analytics',
		title: 'Analytics',
		scope:
			'Delivered, opened, opened full screen, favorited and unfollowed for a publisher’s promotions, as totals only: no view shows a single follower, and any number from fewer than 10 people is hidden.',
		persona: 'designer',
		status: 'reviewed',
		issue: 67,
		options: [
			{
				slug: 'option-1',
				title: 'Numbers in the list',
				summary:
					'The Promotions list carries each sent promotion’s numbers in columns, with 30-day totals above; a row opens a side sheet with the funnel.',
				mobbin: [
					{
						app: 'Loops',
						url: 'https://mobbin.com/screens/116994c2-d023-4a15-8b04-c091822348bf',
						taken: 'Sends and open rate as quiet columns in the campaign list itself.'
					},
					{
						app: 'Customer.io',
						url: 'https://mobbin.com/screens/c58a8a79-3c1b-4e54-8ffc-8e02ebdcc519',
						taken: 'A rate with its count under it, and a totals row above the campaigns.'
					},
					{
						app: 'Kajabi',
						url: 'https://mobbin.com/screens/1bd7d306-6cb4-4e55-807c-691dfa810209',
						taken: 'A dash where there’s nothing to show yet, rather than a misleading 0%.'
					}
				]
			},
			{
				slug: 'option-2',
				title: 'A report per promotion',
				chosen: true,
				summary:
					'Each sent promotion has a report: four numbers across the top beside the usual, the funnel with its drop-off, and the unfollows after.',
				mobbin: [
					{
						app: 'Outseta',
						url: 'https://mobbin.com/screens/7a71aa0b-3ec9-4a09-ad81-bca70ab64b18',
						taken: 'One report per send, with delivered and opened as numbers over thin bars.'
					},
					{
						app: 'Mailchimp',
						url: 'https://mobbin.com/screens/ddfbd5d9-4aec-4614-afdc-94c82bde4fae',
						taken: 'The funnel’s steps in a row, with the drop-off between each.'
					},
					{
						app: 'Juicebox',
						url: 'https://mobbin.com/screens/774a41e7-26b8-43b9-9d05-41db01134411',
						taken: 'Stat cards across the top, each with how it compares.'
					}
				]
			},
			{
				slug: 'option-3',
				title: 'Audience over time',
				summary:
					'An Insights page leads with followers and how many came and went each week, then the usual rates and recent promotions, one line each.',
				mobbin: [
					{
						app: 'Klaviyo',
						url: 'https://mobbin.com/screens/3164af62-f2f2-4f32-a3f3-6d59331ce6ba',
						taken: 'Followers as a line beside new and lost as bars, each with its total above.'
					},
					{
						app: 'Kit',
						url: 'https://mobbin.com/screens/35b96220-1685-4827-a7d1-64bc1419bba1',
						taken: 'Lifetime totals and recent averages in one strip under the chart.'
					},
					{
						app: 'Substack',
						url: 'https://mobbin.com/screens/4bf687f1-37ea-4584-98fb-8fca277b37a1',
						taken: 'A home that opens on the audience, with the latest post beside it.'
					}
				]
			}
		]
	},
	{
		slug: '20-follow-links',
		title: 'Follow links and button',
		scope:
			'A publisher shares one link and can put a follow button on their own website; a new visitor goes from the link to following in one flow, signing up on the way. The button is a plain link, with no script on their site. Each option switches between the publisher’s view and the visitor’s.',
		persona: 'designer',
		status: 'reviewed',
		issue: 68,
		options: [
			{
				slug: 'option-1',
				title: 'Share dialog',
				summary:
					'Share in the studio header opens a dialog with the link, Copy and a QR code, and a tab with the button’s code. The link opens the brand’s public page.',
				mobbin: [
					{
						app: 'Delphi',
						url: 'https://mobbin.com/screens/4bae6e7f-5782-4fb7-89fe-b6c85f99c44b',
						taken: 'A QR code above the link and Copy, in one small dialog.'
					},
					{
						app: 'Wise',
						url: 'https://mobbin.com/screens/d4a38eea-c5a2-41ae-82f6-41502265ec29',
						taken: 'Copy link and Download side by side under the code.'
					},
					{
						app: 'Substack',
						url: 'https://mobbin.com/screens/96f77f32-b1c0-4d4e-882d-592eb08a9d29',
						taken: 'The shared page previewed as a card at the top of the dialog.'
					}
				]
			},
			{
				slug: 'option-2',
				title: 'A follow page',
				chosen: true,
				summary:
					'The link opens a page whose only job is following: who the brand is, one button, recent emails. A Get followers card on the dashboard holds the link and the code.',
				mobbin: [
					{
						app: 'beehiiv',
						url: 'https://mobbin.com/screens/5ae7e5d6-1a93-4ce9-a056-6b490fdc4cd9',
						taken: 'A subscribe page with nothing but the name and one action.'
					},
					{
						app: 'Hashnode',
						url: 'https://mobbin.com/screens/c3c82dc3-8d17-48d3-a891-075c556f9c4a',
						taken: 'A line on what you’ll get, then recent posts below the action.'
					},
					{
						app: 'The New York Times',
						url: 'https://mobbin.com/screens/b7b695c1-8bc7-46a5-a96b-6fe0f383266d',
						taken: 'How often it arrives, said beside the sign-up button.'
					}
				]
			},
			{
				slug: 'option-3',
				title: 'Button builder',
				summary:
					'A Grow page: choose the button’s look and words, see it on a sample of your website, copy its code; the link sits above. Both open the follow page.',
				mobbin: [
					{
						app: 'Chatbase',
						url: 'https://mobbin.com/screens/d552c617-816a-42c2-a930-050e35338e7a',
						taken: 'Settings on the left, the widget live on the right, the code with Copy below.'
					},
					{
						app: 'ElevenLabs',
						url: 'https://mobbin.com/screens/3233daf0-a4c9-435e-b09a-81489a89cc94',
						taken: 'A few named variants as a segmented choice, rather than free styling.'
					},
					{
						app: 'Zendesk',
						url: 'https://mobbin.com/screens/038781ef-06f0-4264-bf53-d8da31d56379',
						taken: 'The preview framed as the customer’s own page.'
					}
				]
			}
		]
	},
	{
		slug: '21-publisher-teams',
		title: 'Publisher teams and roles',
		scope:
			'Inviting people to a publisher, the three roles (owner, admin, designer) and what each may do, and switching between the publishers you belong to. An invite is emailed from invites@unicornemail.com (React Email through Resend), with its link to copy as a backup. Each option switches between the owner’s view, a designer’s, the invite email, and the invitee’s.',
		persona: 'designer',
		status: 'reviewed',
		issue: 69,
		options: [
			{
				slug: 'option-1',
				title: 'One team page',
				summary:
					'Team opens one page: invite on one line at the top, the team with each role as a menu that says what it allows, and invites waiting below, each with Resend email and Copy link. The switcher sits at the top of the sidebar.',
				mobbin: [
					{
						app: 'Lyssna',
						url: 'https://mobbin.com/screens/249efdbd-e4f4-4fc7-a442-97f80c2c9a68',
						taken:
							'Invite as one row above the team, and a role menu where each role says what it can do.'
					},
					{
						app: 'Loops',
						url: 'https://mobbin.com/screens/653b13b2-4f92-41e9-aaae-68bced1e4eee',
						taken:
							'A plain list of the team with “(you)” by your own name, and pending invites in it.'
					},
					{
						app: 'Hotjar',
						url: 'https://mobbin.com/screens/7157c63f-ee8e-46ba-851a-4bd2f21a8dd5',
						taken: 'The switcher at the top left, listing every place you belong to.'
					}
				]
			},
			{
				slug: 'option-2',
				title: 'Invite in a side panel',
				summary:
					'A table of members with a tab for waiting invites. Invite member opens a side panel where each role is a described choice, then confirms the email went, with the link to copy too. Switching is in the account menu.',
				mobbin: [
					{
						app: 'Hashnode',
						url: 'https://mobbin.com/screens/fc3b71d9-60d3-4dea-9302-ec5d7b8505e1',
						taken: 'Team members and Pending invites as tabs, with Invite member at the top right.'
					},
					{
						app: 'beehiiv',
						url: 'https://mobbin.com/screens/08d14944-4ca3-4dee-a021-18722d5d2abe',
						taken: 'Inviting in a side panel, each role a choice with a sentence on what it allows.'
					},
					{
						app: 'Uxcel',
						url: 'https://mobbin.com/screens/3a8bb4e5-cb7b-4148-a0ca-0b92c38d5a6e',
						taken: 'Workspaces listed in the account menu with a check by the current one.'
					}
				]
			},
			{
				slug: 'option-3',
				title: 'Your publishers',
				summary:
					'The studio opens on cards of every publisher you belong to, with your role; choosing one is switching. Team on a card opens a dialog with an invite link per role, emailing one person an invite, and the team.',
				mobbin: [
					{
						app: 'Webflow',
						url: 'https://mobbin.com/screens/e6ef30e7-d8d2-450f-b039-1fd1ccc0bdd3',
						taken: 'The places you belong to as cards on a page of their own.'
					},
					{
						app: 'Cohere',
						url: 'https://mobbin.com/screens/375b879f-604c-4ecf-ab68-1e0da1310259',
						taken: 'An invite link with its role beside it, above inviting one address with a role.'
					},
					{
						app: 'Dub',
						url: 'https://mobbin.com/screens/b810f603-540c-4891-a0f2-9358d8714a58',
						taken: 'Saying in the dialog how long invites last.'
					}
				]
			},
			{
				slug: 'chosen',
				title: 'Option 1, with option 2’s tabs',
				summary:
					'Option 1’s team page, invite line and role menus, with Members and Invited as tabs: the team as a table with when each joined, and waiting invites with Resend email and Copy link.',
				chosen: true,
				mobbin: [
					{
						app: 'Lyssna',
						url: 'https://mobbin.com/screens/249efdbd-e4f4-4fc7-a442-97f80c2c9a68',
						taken:
							'Invite as one row above the team, and a role menu where each role says what it can do.'
					},
					{
						app: 'Hashnode',
						url: 'https://mobbin.com/screens/fc3b71d9-60d3-4dea-9302-ec5d7b8505e1',
						taken: 'Team members and Pending invites as tabs with their counts.'
					},
					{
						app: 'Hotjar',
						url: 'https://mobbin.com/screens/7157c63f-ee8e-46ba-851a-4bd2f21a8dd5',
						taken: 'The switcher at the top left, listing every place you belong to.'
					}
				]
			}
		]
	},
	{
		slug: '22-template-gallery',
		title: 'Template gallery and snippets',
		scope:
			'Starting a promotion from Unicorn Email’s starter templates, your own templates or a past promotion, and snippets: pieces of HTML promotions share, inserted in the editor. Starters are checked like any promotion, and inserting a snippet copies it in. Each option switches between where you start and the editor.',
		persona: 'designer',
		status: 'reviewed',
		issue: 70,
		options: [
			{
				slug: 'option-1',
				title: 'One place to start',
				summary:
					'New promotion opens a full-page picker: starters by goal, your templates and past promotions as tabs, then a name and Start. In the editor, a Snippets dialog to insert one or make a new one.',
				mobbin: [
					{
						app: 'Mailchimp',
						url: 'https://mobbin.com/screens/47854fa3-cef9-4c87-a316-bb0cdaec2e52',
						taken:
							'Choosing a template in a full-page view over the app, with a close in the corner.'
					},
					{
						app: 'Squarespace',
						url: 'https://mobbin.com/screens/4b685ff1-ec9c-47fb-8479-8cd1a212b279',
						taken: 'Goals as tabs across the top, “Previously used” among them, and Start blank.'
					},
					{
						app: 'Kit',
						url: 'https://mobbin.com/screens/547b43d7-4183-401a-bb28-f9fb1ce7b47f',
						taken: '“Add a snippet” as a small dialog over the editor, with search and Create.'
					}
				]
			},
			{
				slug: 'option-2',
				title: 'Templates page with sections',
				summary:
					'The Templates page gains starters above your templates and a Snippets tab; each promotion’s menu gets Duplicate and Save as template. In the editor, snippets sit in a panel beside the code.',
				mobbin: [
					{
						app: 'Wix',
						url: 'https://mobbin.com/screens/29f7f87b-1b77-4d1e-aff4-58b048535a76',
						taken: '“Designed templates” as a section of tall previews named by what they’re for.'
					},
					{
						app: 'Airtable',
						url: 'https://mobbin.com/screens/a2f280ad-4f7f-4b90-aca0-669408121693',
						taken: 'A duplicate dialog with the new name and switches for what comes along.'
					},
					{
						app: 'Pipedrive',
						url: 'https://mobbin.com/screens/638a2296-7814-4e7f-bb54-9068e8b1a22d',
						taken: 'Saved rows as a searchable column of previews beside the email.'
					}
				]
			},
			{
				slug: 'option-3',
				title: 'A library with a large preview',
				summary:
					'A Library page: starters by goal, your templates, past promotions and snippets down the left, cards in the middle, the chosen one large on the right. In the editor, save selected HTML as a snippet.',
				mobbin: [
					{
						app: 'Flodesk',
						url: 'https://mobbin.com/screens/ae778614-ca13-466e-a21e-514fb7de721a',
						taken: '“What’s your goal?” as a plain list down the left of the templates.'
					},
					{
						app: 'Salesforce',
						url: 'https://mobbin.com/screens/54491d87-66f5-49cb-a229-47e179f62c29',
						taken: 'The layouts as small cards with a large preview of the chosen one beside them.'
					},
					{
						app: 'Flodesk',
						url: 'https://mobbin.com/screens/ce6cd555-f787-4cac-98ff-29ced8bc4eeb',
						taken: 'Saved blocks as a column of previews beside the email, to drop back in.'
					}
				]
			},
			{
				slug: 'chosen',
				title: 'Option 1, with option 3’s snippets sheet',
				summary:
					'Option 1’s full-page picker for starters, your templates and past promotions, and in the editor option 3’s Snippets sheet: insert one, or save the selected HTML as a new one.',
				chosen: true,
				mobbin: [
					{
						app: 'Mailchimp',
						url: 'https://mobbin.com/screens/47854fa3-cef9-4c87-a316-bb0cdaec2e52',
						taken:
							'Choosing a template in a full-page view over the app, with a close in the corner.'
					},
					{
						app: 'Squarespace',
						url: 'https://mobbin.com/screens/4b685ff1-ec9c-47fb-8479-8cd1a212b279',
						taken: 'Goals as tabs across the top, “Previously used” among them, and Start blank.'
					},
					{
						app: 'Flodesk',
						url: 'https://mobbin.com/screens/ce6cd555-f787-4cac-98ff-29ced8bc4eeb',
						taken: 'Saved blocks as a column of previews beside the email, to drop back in.'
					}
				]
			}
		]
	},
	{
		slug: '23-notifications',
		title: 'Notifications',
		scope:
			'Opt-in notices that a promotion arrived: an email digest (daily or weekly, from digest@unicornemail.com through Resend) and browser notifications, chosen per publisher you follow. Notices only, never the promotion. Everything starts off, and turning notifications off never unfollows. Each option switches between its settings, the digest email and the browser notification.',
		persona: 'subscriber',
		status: 'reviewed',
		issue: 71,
		options: [
			{
				slug: 'option-1',
				title: 'One Notifications page',
				summary:
					'Notifications in the user menu: the digest and browser notifications as two switches, then every publisher you follow with a menu of which it uses.',
				mobbin: [
					{
						app: 'Later',
						url: 'https://mobbin.com/screens/8b195bbf-955e-4fdc-84a3-a6f9def55c95',
						taken: 'Email and Push as two plain sections of switches on one settings page.'
					},
					{
						app: 'Digg',
						url: 'https://mobbin.com/screens/9d65130e-3cdc-4e42-92f0-892ed535606a',
						taken:
							'General switches first, then each community with its own None / In app / Push menu.'
					},
					{
						app: 'Vanta',
						url: 'https://mobbin.com/screens/a72333eb-ec02-4b30-9e23-bfc794ddfbce',
						taken: 'A digest switch that, once on, offers how often to send it.'
					}
				]
			},
			{
				slug: 'option-2',
				title: 'A bell on each subscription',
				chosen: true,
				summary:
					'No new page: each row in Subscriptions gains a bell menu. Choosing a channel that’s off turns it on, with a short note before the browser asks. Notification settings above the list.',
				mobbin: [
					{
						app: 'Campsite',
						url: 'https://mobbin.com/screens/630d697e-38e2-4c5c-9608-68eb1ffb5c98',
						taken: 'A bell beside Joined on each channel row, opening its notification choices.'
					},
					{
						app: 'Slack',
						url: 'https://mobbin.com/screens/2b4ce17d-4c08-4230-aea5-9266b7bc5493',
						taken: 'Each choice in the menu with a line saying what it means.'
					},
					{
						app: 'hilos',
						url: 'https://mobbin.com/screens/8e09c2a5-98e3-444f-bcf2-f88ba533ca1f',
						taken:
							'Saying what notifications are for, and that the browser asks next, before it asks.'
					}
				]
			},
			{
				slug: 'option-3',
				title: 'Asked when you follow',
				summary:
					'Following ends with one question: the digest and this browser as two unticked boxes, and Not now. Account gains a Notifications section with a table, a box per channel per publisher.',
				mobbin: [
					{
						app: 'Eventbrite',
						url: 'https://mobbin.com/screens/7ce4d5f5-4524-4050-914f-ff763e3340fa',
						taken: 'Asking about alerts straight after following, over the page you followed from.'
					},
					{
						app: 'AirOps',
						url: 'https://mobbin.com/screens/a33cf381-5620-42a5-8533-afa05089d716',
						taken: 'A table with one row per thing and one column of switches per channel.'
					},
					{
						app: 'Intercom',
						url: 'https://mobbin.com/screens/2f3ff7ad-6480-4b4f-8736-5a7b7547b4ec',
						taken: 'Each channel named and explained once at the head of its column.'
					}
				]
			}
		]
	},
	{
		slug: '24-inbox-organization',
		title: 'Inbox organization and power-user tools',
		scope:
			'Muting a publisher (new promotions skip the inbox for Archive; you keep following), labels, saved searches, bulk actions with labelling and muting, keyboard shortcuts for every action, and a command palette. Each option makes all of them clickable and runs the same shortcuts: J and K move, X selects, E archives, S favorites, U marks read, L labels, M mutes, / searches, ? lists them and ⌘K opens commands.',
		persona: 'subscriber',
		status: 'reviewed',
		issue: 72,
		options: [
			{
				slug: 'option-1',
				title: 'Labels down the left',
				summary:
					'A column beside the list: the four folders, your labels with counts and a plus for a new one, then saved searches. Selecting adds Label and Mute to the bulk toolbar; a Shortcuts button opens the list of keys.',
				mobbin: [
					{
						app: 'Cloaked',
						url: 'https://mobbin.com/screens/be1d5c4b-2c3a-4173-b04d-5aa37f46609c',
						taken:
							'A second column with the mailboxes, then categories under their own heading with a plus to add one.'
					},
					{
						app: 'Proton',
						url: 'https://mobbin.com/screens/c4463e29-f21c-414f-9bc6-ff781741d52d',
						taken:
							'Label as from the bulk toolbar: a list with a filter field and a tick per label.'
					},
					{
						app: 'Zendesk',
						url: 'https://mobbin.com/screens/f679b815-490f-4349-a70b-36c23bb89a18',
						taken: 'The shortcuts dialog in two columns, grouped by where they work, keys as chips.'
					}
				]
			},
			{
				slug: 'option-2',
				title: 'Everything from ⌘K',
				summary:
					'The inbox looks as it does today. The search field becomes Search or run a command: search, save a search, go to a label or saved search, and label, mute or archive with each key beside it. A line at the foot teaches the keys; where you are shows as chips.',
				mobbin: [
					{
						app: 'Superhuman Mail',
						url: 'https://mobbin.com/screens/1f3fb485-0f95-4826-bca2-74fed2449f6f',
						taken:
							'One command box over the inbox listing actions such as Label, each with its key on the right.'
					},
					{
						app: 'ClickUp',
						url: 'https://mobbin.com/screens/137326d0-2a37-48a8-8d27-cf85dee3d85e',
						taken:
							'Search and commands in one box at the top of the page, with a hint along its foot.'
					},
					{
						app: 'Notion Mail',
						url: 'https://mobbin.com/screens/8aec2e56-7abe-4a9f-8117-b4e5392db612',
						taken: 'What the list is showing as removable chips above it.'
					}
				]
			},
			{
				slug: 'option-3',
				title: 'Views beside the folders',
				chosen: true,
				summary:
					'Saved searches become views, tabs after the four folders. Label, Publisher and Unread filters narrow any folder, and Save as view keeps them. Every row ends in a menu with Label, Mute and the rest, each with its key; the shortcuts list can be searched.',
				mobbin: [
					{
						app: 'Notion Mail',
						url: 'https://mobbin.com/screens/56b847ba-3585-4b1e-9c84-3bb70cd9797d',
						taken:
							'Views kept alongside the inbox, with the filters that make each one as chips above the list.'
					},
					{
						app: 'Pipedrive',
						url: 'https://mobbin.com/screens/9f7f7509-c104-4490-9995-46071e539830',
						taken:
							'Labels and Filters as two menus above the list, and a small form to name a new one.'
					},
					{
						app: 'Frame.io',
						url: 'https://mobbin.com/screens/7bf0c9af-dd42-4511-a35e-15e097df461b',
						taken: 'A shortcuts list with a search field at the top.'
					}
				]
			}
		]
	},
	{
		slug: '25-installable-app',
		title: 'Installable app and offline reading',
		scope:
			'Installing Unicorn Email from the browser (a button where the browser offers one, steps for Safari on iPhone and iPad), keeping promotions you have opened readable offline, showing what is and is not on this device, and changes made offline waiting until the connection is back.',
		persona: 'subscriber',
		status: 'reviewed',
		issue: 73,
		options: [
			{
				slug: 'option-1',
				title: 'Kept as you read',
				chosen: true,
				summary:
					'Every promotion you open is kept on this device, with nothing to manage. Install is one header button with a short popover. Offline, a bar says so, unopened promotions stay listed but greyed, and waiting changes are counted, then confirmed when you are back.',
				mobbin: [
					{
						app: 'Base',
						url: 'https://mobbin.com/screens/54a9d37e-f506-441e-a095-3948604f9df1',
						taken: 'Install offered small and out of the way, never blocking the page.'
					},
					{
						app: 'Podia',
						url: 'https://mobbin.com/screens/9aa533e5-2042-4aaf-9470-097fef5f080c',
						taken: 'A plain bar inside the page saying you are disconnected and what that means.'
					},
					{
						app: 'Docusign',
						url: 'https://mobbin.com/screens/42948b73-a83c-40c0-819c-6f96133201dc',
						taken: 'Sync pending on the row itself, so you see which change is waiting.'
					},
					{
						app: 'Matter',
						url: 'https://mobbin.com/screens/a74513f3-68dd-43b9-91ba-a3285a271b7d',
						taken: 'A short note when syncing finishes, then out of the way.'
					}
				]
			},
			{
				slug: 'option-2',
				title: 'An On this device folder',
				summary:
					'A fifth tab lists every promotion you have opened, the room they take and Remove all. Install is offered once as a card above the list. Offline, the inbox opens on this device and the other folders wait for the connection.',
				mobbin: [
					{
						app: 'Singapore Airlines',
						url: 'https://mobbin.com/screens/e62c023c-202c-4d8c-a56a-d0c51398ca65',
						taken:
							'Downloaded as a tab beside All, with how much is stored and Delete all on one line.'
					},
					{
						app: 'Headspace',
						url: 'https://mobbin.com/screens/43d841d6-90be-4f12-8082-874271af24ea',
						taken: 'Available offline as its own list, cleared with one button.'
					},
					{
						app: 'Notion',
						url: 'https://mobbin.com/screens/09c6a582-6d39-42ff-a9ed-b1a7ee39cc8e',
						taken: 'The app offered once, with what it adds as a short list, and a way to skip.'
					},
					{
						app: 'Docusign',
						url: 'https://mobbin.com/screens/42948b73-a83c-40c0-819c-6f96133201dc',
						taken: 'Sync pending on the row itself, so you see which change is waiting.'
					}
				]
			},
			{
				slug: 'option-3',
				title: 'A sync status in the header',
				summary:
					'A header status says Up to date or Offline with changes waiting, and opens a panel: connection, what is on this device, each waiting change, last synced. Offline, the list shows only this device. Get the app opens steps for each browser, iPhone included.',
				mobbin: [
					{
						app: 'Crouton',
						url: 'https://mobbin.com/screens/2ec1d29c-8a03-4e15-9022-bdbc2c9de4dd',
						taken:
							'Sync status as a short list: account, storage, items in the cloud, items on device.'
					},
					{
						app: 'talabat',
						url: 'https://mobbin.com/screens/2f68839e-8d97-493c-934f-6d0a0686860b',
						taken: 'Numbered steps for adding to the iPhone home screen, one action each.'
					},
					{
						app: 'Arc Search',
						url: 'https://mobbin.com/screens/6f3c045d-a951-49f7-9abd-b6073570e1eb',
						taken: 'One clear reason to install up top, with Maybe later beside the main button.'
					},
					{
						app: 'Qantas',
						url: 'https://mobbin.com/screens/18f77caf-19d5-4199-98b4-a36f34096d23',
						taken: 'Offline said once, plainly, without replacing what you can still use.'
					}
				]
			}
		]
	},
	{
		slug: '26-countdown',
		title: 'Countdown component',
		scope:
			'The first interactive component: a countdown a designer places in a promotion, as readers see it while counting, in the last hour and once ended, with reduced motion, and how the designer sets it up and styles it with custom properties and ::part().',
		persona: 'designer',
		status: 'reviewed',
		issue: 76,
		options: [
			{
				slug: 'option-1',
				title: 'Tiles for each unit',
				chosen: true,
				summary:
					'Days, hours, minutes and seconds each in a tile with its label under it. Days drop off when none are left, the tiles take the accent color in the last hour, and numbers slide in unless motion is reduced. Ended text replaces the tiles.',
				mobbin: [
					{
						app: 'Flodesk',
						url: 'https://mobbin.com/screens/02f3dc8a-42d8-4291-a0f1-450d9b5bf4ad',
						taken:
							'Four units in a row with small uppercase labels under the numbers, inside an email.'
					},
					{
						app: 'Best Buy',
						url: 'https://mobbin.com/screens/c6c6542c-e6cc-4bdb-aa16-26c5a9f3aab6',
						taken: 'Each number in its own dark tile, with the unit under it.'
					},
					{
						app: 'Swiggy',
						url: 'https://mobbin.com/screens/b50167a6-96ba-4ea8-8a3e-bb9b5d6267a5',
						taken: 'Tiles joined into one block that sits on top of the promotion artwork.'
					},
					{
						app: 'Uxcel',
						url: 'https://mobbin.com/screens/165ede79-21ff-4a81-adda-68a942c39c21',
						taken:
							'Days shown only while there are some, and the timer between the offer and its button.'
					}
				]
			},
			{
				slug: 'option-2',
				title: 'A band across the top',
				summary:
					'One line, "Ends in 2d 04h 13m", as a band across the top or inline anywhere. Minutes until the last hour, then seconds and the accent color with "Hurry, ends in 4:58". A dot pulses unless motion is reduced.',
				mobbin: [
					{
						app: 'Codecademy',
						url: 'https://mobbin.com/screens/671e6416-420b-4da7-86cb-b5898151d3ff',
						taken: 'The countdown as a band across the top, with the offer beside it.'
					},
					{
						app: 'Shop',
						url: 'https://mobbin.com/screens/6bf37a0e-818a-4cbd-926d-4597fd5b7b8b',
						taken: 'A tinted strip with "your special offer ends in" and the time in bold.'
					},
					{
						app: 'Temu',
						url: 'https://mobbin.com/screens/5c04090f-fe1a-43d3-907b-eb28ab344e52',
						taken: 'A short "Ends in" with the numbers inline, small enough to sit by a heading.'
					},
					{
						app: 'Etsy',
						url: 'https://mobbin.com/screens/d5036f13-895e-430a-b336-acb25427dd4c',
						taken: '"Sale ends in" as one line of colored text, not a block of its own.'
					}
				]
			},
			{
				slug: 'option-3',
				title: 'The deadline, with a bar',
				summary:
					'The deadline in the reader’s own time, what is left in whole units and a bar for how much of the sale has gone. Nothing changes faster than once a minute; the last hour turns the accent color.',
				mobbin: [
					{
						app: 'Navan',
						url: 'https://mobbin.com/screens/adcb5dcd-e39f-42f6-97ea-70e82da369fc',
						taken:
							'Time left in a quiet tinted panel, with a sentence on what happens when it runs out.'
					},
					{
						app: 'GetYourGuide',
						url: 'https://mobbin.com/screens/3e9f4aae-add7-4646-82e8-1f39eea9ec32',
						taken: 'A small note with a clock icon and the time in plain words, not a big clock.'
					},
					{
						app: 'Uniswap',
						url: 'https://mobbin.com/screens/80c963a6-fe5e-4371-abd1-01721c08bc00',
						taken: '"Ends in 5d 8h 7m" with no seconds, and a progress bar for how far along it is.'
					},
					{
						app: 'Klook',
						url: 'https://mobbin.com/screens/c7d634f7-7bd4-4067-a492-9db0de516196',
						taken: 'The deadline next to the action it is about, in the same type as the heading.'
					}
				]
			}
		]
	},
	{
		slug: '27-carousel',
		title: 'Carousel component',
		scope:
			'The second interactive component: a carousel of slides, each an image with a title, caption and link, as readers see it on a wide and a narrow pane and with reduced motion, and how the designer sets it up and styles it with custom properties and ::part().',
		persona: 'designer',
		status: 'reviewed',
		issue: 76,
		options: [
			{
				slug: 'option-1',
				title: 'One slide at a time',
				summary:
					'One wide image at a time, with round arrows on its edges and dots and a count under it. The title, caption and link sit under the image. The arrows stop at each end, and slides slide unless motion is reduced.',
				mobbin: [
					{
						app: 'Expedia',
						url: 'https://mobbin.com/screens/b61b9d97-93dd-494a-8116-079e45d34837',
						taken: 'A rounded image the width of the content, with small round arrows on its edges.'
					},
					{
						app: 'Navan',
						url: 'https://mobbin.com/screens/6044a8ab-0390-4795-8232-3b1f89c4a2a4',
						taken: 'A quiet count under the image instead of a long row of dots.'
					},
					{
						app: 'Unity',
						url: 'https://mobbin.com/screens/69d28666-3e76-47ce-9ead-a922a78f7dcc',
						taken: 'Dots and the count together, centred under the image.'
					},
					{
						app: 'Hers',
						url: 'https://mobbin.com/screens/460f43c8-4009-40ef-a09f-cc37eef69f5a',
						taken: 'Controls kept small and low so the product photo stays the point.'
					}
				]
			},
			{
				slug: 'option-2',
				title: 'A row of cards',
				chosen: true,
				summary:
					'Cards in a row the reader swipes or scrolls, with the next one peeking in at the edge. Each card has its image, title, caption and link. Round arrows sit beside the label above the row; cards snap into place.',
				mobbin: [
					{
						app: 'UNIQLO',
						url: 'https://mobbin.com/screens/4532c33a-ec94-446f-be03-1145dc85ded6',
						taken: 'A row of product cards with the next one cut off at the edge, inviting a swipe.'
					},
					{
						app: 'Shop',
						url: 'https://mobbin.com/screens/c7843a19-a6c4-4874-b714-b2ed852a40ba',
						taken: 'Rounded cards with the image on a tinted ground and short text under it.'
					},
					{
						app: 'Apple Store',
						url: 'https://mobbin.com/screens/83209a2c-4782-4d86-b403-8be7b41a8165',
						taken: 'A heading over a row of large cards, one product filling most of the width.'
					},
					{
						app: 'Instacart',
						url: 'https://mobbin.com/screens/9947fc6f-7a02-4227-8f5c-3c55834ddb59',
						taken:
							'Small round previous and next arrows at the end of the row’s heading, not over the cards.'
					}
				]
			},
			{
				slug: 'option-3',
				title: 'A big image with thumbnails',
				summary:
					'One large image with its count in the corner and a strip of thumbnails under it, each a button to its slide. The current thumbnail is outlined; small arrows on the image step through in order.',
				mobbin: [
					{
						app: 'Etsy',
						url: 'https://mobbin.com/screens/6e8d5e11-bf80-482a-8f64-cb5d9e8f3008',
						taken:
							'Thumbnails beside the main image as a way in, with round arrows on the image too.'
					},
					{
						app: 'lululemon',
						url: 'https://mobbin.com/screens/5cc6a179-a109-42a1-a165-030d2737e18a',
						taken: 'A row of small thumbnails under the image, the current one marked.'
					},
					{
						app: 'Dollar Shave Club',
						url: 'https://mobbin.com/screens/1ff8560b-a81e-44f1-a8e0-52380d67bd9e',
						taken: 'Square thumbnails in an even strip the width of the image.'
					},
					{
						app: 'adidas',
						url: 'https://mobbin.com/screens/da4350ea-1c88-4c41-b22b-ff7d07408ee0',
						taken: 'Plain arrows and a thumbnail strip, with the image doing the talking.'
					}
				]
			}
		]
	},
	{
		slug: '28-accordion',
		title: 'Accordion component',
		scope:
			'The third interactive component: questions or headings that open to show their answers, each answer rich text, as readers see it on a wide and a narrow pane and with reduced motion, and how the designer sets it up and styles it with custom properties and ::part().',
		persona: 'designer',
		status: 'reviewed',
		issue: 280,
		options: [
			{
				slug: 'option-1',
				title: 'Divided rows',
				summary:
					'Full-width rows divided by hairlines, each a bold question with a chevron at its end that turns when the answer opens. Several answers can be open at once. The quietest: it reads as part of the promotion’s text.',
				mobbin: [
					{
						app: 'Tripadvisor',
						url: 'https://mobbin.com/screens/35ea2f51-0bb3-4f1c-b970-e822f849a644',
						taken:
							'Bold questions in full-width rows with hairlines, the answer in plain text under its row.'
					},
					{
						app: 'Beli',
						url: 'https://mobbin.com/screens/4075adf2-b705-466b-9944-4011513ba009',
						taken: 'A chevron at the end of each question that turns to point up when it is open.'
					},
					{
						app: 'IKEA',
						url: 'https://mobbin.com/screens/e52d2f35-255b-4bd5-ac13-64aa0c45a2bb',
						taken: 'Long questions wrapping onto two lines, with the chevron staying at the end.'
					},
					{
						app: 'Chime',
						url: 'https://mobbin.com/screens/429caf0e-1a6b-4069-8b16-db0073f4cdfa',
						taken: 'Several answers open at once, each under its own question.'
					}
				]
			},
			{
				slug: 'option-2',
				title: 'Separate cards',
				chosen: true,
				summary:
					'Each question in its own rounded card with space between; the open card takes a soft tint. A small chevron at the end of each question, and several can be open at once. The easiest to tap on a phone.',
				mobbin: [
					{
						app: 'Alan',
						url: 'https://mobbin.com/screens/f35c6e5e-a199-45d1-a92d-2cd05ca89401',
						taken:
							'Separate rounded cards for each question, the open one tinted with its answer inside.'
					},
					{
						app: 'Deel',
						url: 'https://mobbin.com/screens/f0de1a05-e4e8-4ff5-a044-ef66f071a9e5',
						taken:
							'Cards with a light border and generous padding, the chevron at the end of the question.'
					},
					{
						app: 'Zip',
						url: 'https://mobbin.com/screens/0e8de6d6-0250-4da3-9b76-62aa138b4caf',
						taken:
							'A tinted ground for the open answer, with the answer’s text in the card under its question.'
					},
					{
						app: 'Flo',
						url: 'https://mobbin.com/screens/d85ff12c-19f5-4638-b197-f0df8e53c506',
						taken: 'A short heading over the cards naming what the questions are about.'
					}
				]
			},
			{
				slug: 'option-3',
				title: 'Product details',
				summary:
					'Short headings in small capitals between firm rules, each with a plus that becomes a minus. One answer open at a time, so the promotion keeps its length. Looks like the product pages readers already know.',
				mobbin: [
					{
						app: 'H&M',
						url: 'https://mobbin.com/screens/ad8f75af-fe81-4910-8cd9-594012290f75',
						taken: 'Short headings in capitals with a plus at the end, between thin rules.'
					},
					{
						app: 'On',
						url: 'https://mobbin.com/screens/27cc38cc-9f07-4288-80fc-67c304bfe9d5',
						taken: 'Darker rules above and below the whole list, setting it apart from the page.'
					},
					{
						app: 'UNIQLO',
						url: 'https://mobbin.com/screens/e6229478-45e6-48cb-8c75-3917b2a11af5',
						taken: 'Delivery and returns as sections of their own, closed until the reader asks.'
					},
					{
						app: 'Vestiaire Collective',
						url: 'https://mobbin.com/screens/92d3ecc0-c19a-4360-969e-0cd8e3adb692',
						taken: 'One section open with its text under the heading, the others closed below it.'
					}
				]
			}
		]
	},
	{
		slug: '29-studio-interactive',
		title: 'Interactive promotions in the studio',
		scope:
			'Placing approved components in a promotion, setting their props, writing the static version, previewing both with and without reduced motion, and the problems and runtime diagnostics, in the studio editor (07, option 4).',
		persona: 'designer',
		status: 'reviewed',
		issue: 77,
		options: [
			{
				slug: 'option-1',
				title: 'A components panel',
				summary:
					'A panel down the right lists the components in slot order with Insert; choosing one shows its props and, a tab away, its notes for designers. Problems sit at the top of the panel. Interactive and Static switch above the canvas, with a Reduced motion toggle.',
				mobbin: [
					{
						app: 'Klaviyo',
						url: 'https://mobbin.com/screens/9d94329c-ddd3-4cd8-bf4c-830fb142a69b',
						taken: 'A panel of blocks to add beside the email, each a tile with an icon and a name.'
					},
					{
						app: 'Subframe',
						url: 'https://mobbin.com/screens/39e3a288-f9b4-4eb2-9136-8ded8eb1cfb4',
						taken:
							'A selected component’s properties down the right, one field per prop, by its name.'
					},
					{
						app: 'Copy.ai',
						url: 'https://mobbin.com/screens/fb185c31-5e75-4d03-ad8a-021c8a8b10d3',
						taken:
							'The problems found in a step as a red box at the top of its panel, one line each.'
					}
				]
			},
			{
				slug: 'option-2',
				title: 'Tabs beside the code',
				summary:
					'Components and Static version become tabs beside HTML and CSS, each component a section of props in slot order. The preview switches between Interactive, Reduced motion and Static, with a strip of problems and a runtime log under it.',
				mobbin: [
					{
						app: 'Customer.io',
						url: 'https://mobbin.com/screens/7ff655ef-4321-4fbe-9b8a-809b501ab805',
						taken:
							'The email’s versions (HTML, Text, AMP) as tabs over one code editor, and a strip of Problems and checks under the preview.'
					},
					{
						app: 'Databricks',
						url: 'https://mobbin.com/screens/bc851bab-0aaf-4cb2-a096-d2ccc6990c20',
						taken: 'An issues panel under the work with a count of errors, each row one issue.'
					},
					{
						app: 'Retool',
						url: 'https://mobbin.com/screens/acd88db5-849e-41a5-9fc5-3e1255759803',
						taken:
							'A component’s settings as stacked sections, its list of entries editable in place.'
					}
				]
			},
			{
				slug: 'option-3',
				title: 'Edit it in the preview',
				summary:
					'The preview leads: each component is outlined with its name, and clicking one opens a card of its props over the canvas. Compare puts the static version beside the interactive one. Problems run along the bottom of the canvas one at a time; Insert opens a palette.',
				mobbin: [
					{
						app: 'MagicPath',
						url: 'https://mobbin.com/screens/a2a58a42-bc0d-4ad2-9832-e3510ffbbc62',
						taken:
							'A visual edit mode over the preview, the chosen element outlined with its name and its settings in a card beside it.'
					},
					{
						app: 'Framer',
						url: 'https://mobbin.com/screens/582f59ab-0756-4e52-8fb1-34e79292d8f3',
						taken: 'The component’s name in a small tab on its outline, in the canvas itself.'
					},
					{
						app: 'v0',
						url: 'https://mobbin.com/screens/a745917c-fd1e-4499-be25-c4d8063802b9',
						taken:
							'An error bar along the bottom of the preview, “1 of 2” with arrows between problems.'
					}
				]
			},
			{
				slug: 'chosen',
				title: 'Option 1, editing in the preview from option 3',
				chosen: true,
				summary:
					'Option 1’s components panel, with option 3’s outlines in the interactive preview: each component outlined with its name, and clicking one opens its props in the panel.',
				mobbin: [
					{
						app: 'Subframe',
						url: 'https://mobbin.com/screens/39e3a288-f9b4-4eb2-9136-8ded8eb1cfb4',
						taken:
							'A selected component’s properties down the right, one field per prop, by its name.'
					},
					{
						app: 'MagicPath',
						url: 'https://mobbin.com/screens/a2a58a42-bc0d-4ad2-9832-e3510ffbbc62',
						taken: 'A visual edit mode over the preview, the chosen element outlined with its name.'
					},
					{
						app: 'Framer',
						url: 'https://mobbin.com/screens/582f59ab-0756-4e52-8fb1-34e79292d8f3',
						taken: 'The component’s name in a small tab on its outline, in the canvas itself.'
					}
				]
			}
		]
	},
	{
		slug: '30-tabs',
		title: 'Tabs component',
		scope:
			'The fourth interactive component: a few short panels of rich text sharing one space, one showing at a time, as readers see them on a wide and a narrow pane and with reduced motion, and how the designer sets them up and styles them with custom properties and ::part().',
		persona: 'designer',
		status: 'reviewed',
		issue: 280,
		options: [
			{
				slug: 'option-1',
				title: 'Underlined row',
				chosen: true,
				summary:
					'The tabs as plain words in one row over a hairline, a firm line under the chosen one that slides to the next. With more tabs than fit, the row scrolls sideways and fades at the edge. The quietest, and the one that holds the most tabs.',
				mobbin: [
					{
						app: 'ZARA',
						url: 'https://mobbin.com/screens/4e9f7965-a073-45f7-9bab-8915c6909410',
						taken:
							'Plain text tabs in one row above the details of a product, the chosen one in heavier type.'
					},
					{
						app: 'Erewhon',
						url: 'https://mobbin.com/screens/3a8cb035-47fa-462d-8487-fe38ce3dc002',
						taken: 'A thin line under the chosen tab only, the other tab in grey.'
					},
					{
						app: 'Ro',
						url: 'https://mobbin.com/screens/9e78b9a2-dbee-4a5e-a961-b58e268776d6',
						taken: 'A hairline under the whole row, with a thicker bar on it under the chosen tab.'
					},
					{
						app: 'Tripadvisor',
						url: 'https://mobbin.com/screens/2ccad18a-fda6-4012-b821-e44e697ca6e7',
						taken:
							'A row too long for the phone that scrolls sideways, cut off at the edge so the reader sees there is more.'
					}
				]
			},
			{
				slug: 'option-2',
				title: 'Segmented control',
				summary:
					'Two to four short names sharing one rounded track, the chosen one a raised tile that slides across. Every choice is always in view and easy to tap, but names have to stay short.',
				mobbin: [
					{
						app: 'Cash App',
						url: 'https://mobbin.com/screens/71b5c8ff-9548-4d6f-ad60-1f046ff47414',
						taken:
							'A rounded grey track across the full width, the chosen half white, over a panel of text and a list.'
					},
					{
						app: 'Jobber',
						url: 'https://mobbin.com/screens/2764ce79-bb9b-4ead-bb52-cd56dc495945',
						taken: 'Several short names sharing one track, the chosen one a raised white tile.'
					},
					{
						app: 'Apple Fitness',
						url: 'https://mobbin.com/screens/01e6de48-395e-4adf-b282-750de5fc5095',
						taken: 'Three equal segments with the content starting straight under them.'
					},
					{
						app: 'Atoms',
						url: 'https://mobbin.com/screens/7037a1be-5169-4544-93f1-cd0af9daaaf3',
						taken:
							'A warm neutral track on an off-white page, with no colour needed to show the choice.'
					}
				]
			},
			{
				slug: 'option-3',
				title: 'List beside the panel',
				summary:
					'The names in a list down the side, the chosen one marked, with its panel alongside. Room for longer names and up to eight of them. On a narrow pane the list becomes a row of pills above the panel.',
				mobbin: [
					{
						app: 'Intercom',
						url: 'https://mobbin.com/sites/sections/fe15fe44-d336-4234-9780-e70800155eb1',
						taken:
							'Names in a list divided by hairlines, the chosen one dark with a mark at its start, its content alongside.'
					},
					{
						app: 'Ada',
						url: 'https://mobbin.com/sites/sections/9b10b8f3-262e-497f-9d9a-6dabc7e14593',
						taken:
							'A short vertical list where the chosen name is filled in and changes what is beside it.'
					},
					{
						app: 'Sonos',
						url: 'https://mobbin.com/screens/c67331c3-0a11-4971-b098-f1144046f003',
						taken: 'On a phone, a row of pills that scrolls sideways, the chosen one solid black.'
					}
				]
			}
		]
	},
	{
		slug: '31-quiz',
		title: 'Quiz component',
		scope:
			'The fifth interactive component: a few multiple-choice questions that match the reader to one of a few results, as readers see it on a wide and a narrow pane and with reduced motion, and how the designer sets it up and styles it with custom properties and ::part().',
		persona: 'designer',
		status: 'reviewed',
		issue: 280,
		options: [
			{
				slug: 'option-1',
				title: 'One question at a time',
				chosen: true,
				summary:
					'One question with its answers as full-width rows, a bar in segments above it, and Back and Next under it. Nothing moves until the reader presses Next, so a wrong tap costs nothing. It needs no pictures and has the most room for long answers.',
				mobbin: [
					{
						app: 'Calm Sleep',
						url: 'https://mobbin.com/screens/54b48274-453e-4f41-af46-17445bf27172',
						taken:
							'Answers as full-width rows with a round mark at the end, the chosen one outlined and ticked, and Next under them.'
					},
					{
						app: 'SKIMS',
						url: 'https://mobbin.com/screens/504fbea0-a4bc-4dfa-a159-206ed4012e1a',
						taken:
							'A bar with one segment for each question, and Continue greyed out until one is chosen.'
					},
					{
						app: 'Speechify',
						url: 'https://mobbin.com/screens/7098210e-e083-4635-badd-e77692e3474c',
						taken: '“Question 2 of 10” in small grey type over the question.'
					},
					{
						app: 'Amazon Shopping',
						url: 'https://mobbin.com/screens/8a76bb41-a051-4605-af80-1474aaba217c',
						taken: 'The result in place of the questions, with a quiet link to take the quiz again.'
					}
				]
			},
			{
				slug: 'option-2',
				title: 'Picture cards',
				summary:
					'One question at a time, each answer a card with a picture. One tap chooses and moves on, so three questions take three taps. The most inviting, but the designer has to supply a picture for every answer.',
				mobbin: [
					{
						app: 'Amazon Shopping',
						url: 'https://mobbin.com/screens/a332d434-2e2e-4ceb-b34f-cff2ca6c3e08',
						taken:
							'Four outlined cards, two by two, each a simple drawing over its name, with “1 / 8” and a thin line above the question.'
					},
					{
						app: 'Tock',
						url: 'https://mobbin.com/screens/3e78187d-72b8-4844-aec3-6df3287e079b',
						taken: 'Plain line drawings in one style, so the answers read as a set.'
					},
					{
						app: 'Shop',
						url: 'https://mobbin.com/screens/743d9c5b-419a-44aa-9639-89978655e843',
						taken: '“Tap one”: the tap itself is the answer, with no button to confirm it.'
					},
					{
						app: 'Warby Parker',
						url: 'https://mobbin.com/screens/76f48f23-f647-4d14-838e-6d60b7199428',
						taken: 'The result as one large picture of the product with its name under it.'
					}
				]
			},
			{
				slug: 'option-3',
				title: 'All on one page',
				summary:
					'Every question in view at once, answers as short pills, and the result in a box under them that fills in after the last answer. Readers see how short it is, and can change one answer and watch the result change. Best for two or three quick questions.',
				mobbin: [
					{
						app: 'Patreon',
						url: 'https://mobbin.com/screens/a9f5c3a1-d4b0-4266-9546-d23cc1a5c9c3',
						taken:
							'Several headed groups of outlined pills on one page, the chosen ones solid black.'
					},
					{
						app: 'Cosmos',
						url: 'https://mobbin.com/screens/526d39a3-4416-4756-88df-5aedc49d8f99',
						taken: 'A count of the answers so far at the bottom, “3 / 3”.'
					},
					{
						app: 'Hims',
						url: 'https://mobbin.com/screens/6ad7b868-2243-49ad-8510-8249fa532447',
						taken:
							'The reader’s answers still in view as pills right above the product they led to.'
					}
				]
			}
		]
	},
	{
		slug: '32-before-and-after',
		title: 'Before-and-after slider',
		scope:
			'The sixth interactive component: two pictures of the same thing, before and after, as readers see them on a wide and a narrow pane and with reduced motion, and how the designer sets it up and styles it with custom properties and ::part().',
		persona: 'designer',
		status: 'reviewed',
		issue: 280,
		options: [
			{
				slug: 'option-1',
				title: 'Drag the divider',
				chosen: true,
				summary:
					'The two pictures share one frame, split by a white line with a round handle. The reader drags the line, or taps anywhere on the picture to bring it there. It takes the least room and is the kind most readers know, but the line and handle always cover a little of the picture.',
				mobbin: [
					{
						app: 'Photoroom',
						url: 'https://mobbin.com/screens/c81968f1-67c1-4652-bd13-bf8595e8605c',
						taken:
							'Both versions of a photo in one frame, cut by a straight line that starts in the middle.'
					},
					{
						app: 'Hers',
						url: 'https://mobbin.com/screens/dc7b6682-eff4-4591-be82-a6d5d9fd6f62',
						taken: 'A small white pill in the corner of each half, naming it.'
					},
					{
						app: 'Butter',
						url: 'https://mobbin.com/sites/sections/3e1db400-2e9f-477c-bdc7-f9209d245ca5',
						taken:
							'A thin white line down the full height of what it cuts, with its marker in white too.'
					}
				]
			},
			{
				slug: 'option-2',
				title: 'Slider under the picture',
				summary:
					'The same split picture with only a thin line on it, and the control below: a wide track between “Before” and “After”, with room for a sentence on each side. A finger never covers the picture or gets in the way of scrolling, and there is a place for words, but it is the tallest option.',
				mobbin: [
					{
						app: 'Photoroom',
						url: 'https://mobbin.com/screens/581c0f2a-743c-4464-bb1a-c5ac3c2c2625',
						taken:
							'A thick rounded track with a large white knob under the picture, between the words Before and After.'
					},
					{
						app: 'Canva',
						url: 'https://mobbin.com/screens/7c27899a-7b1e-4178-92c6-7c985ed42764',
						taken: 'The picture left clear, with the slider in its own area below it.'
					},
					{
						app: 'Yazio',
						url: 'https://mobbin.com/screens/7f05927d-90a9-4fc4-be2b-633648fb1664',
						taken: 'A caption under each half of the picture, in small grey type.'
					}
				]
			},
			{
				slug: 'option-3',
				title: 'Two buttons',
				summary:
					'One whole picture at a time, and a switch between Before and After under it. A tap fades one into the other, so the change shows in place, over the whole picture. No dragging at all, and the easiest to use with one hand or a switch device, but readers can’t look at both at once.',
				mobbin: [
					{
						app: 'Google Arts & Culture',
						url: 'https://mobbin.com/screens/379dc3f4-fcff-4a8a-a4cb-3e5a3356dfce',
						taken: 'Two joined buttons that change how one picture is shown, the chosen one filled.'
					},
					{
						app: 'Depop',
						url: 'https://mobbin.com/screens/6ddbe876-edc9-4d7b-ba12-90646da8aa7f',
						taken: 'A grey switch as wide as the picture above it, the chosen part raised in white.'
					},
					{
						app: 'Yazio',
						url: 'https://mobbin.com/screens/7f05927d-90a9-4fc4-be2b-633648fb1664',
						taken: 'Plain Before and After as the only words the pictures need.'
					}
				]
			}
		]
	},
	{
		slug: '33-segments',
		title: 'Segments from declared preferences',
		scope:
			'Sending a promotion to part of a brand’s followers, by what they said they want and nothing else: how a subscriber says it when following and changes it later, what the brand sets up, and the new “Who is it for?” step when publishing.',
		persona: 'shared',
		status: 'reviewed',
		issue: 79,
		options: [
			{
				slug: 'option-1',
				title: 'Topics from each brand',
				chosen: true,
				summary:
					'Each brand lists up to eight topics it writes about. Following asks “Everything, or only some topics?”, and Subscriptions lets you change it. The brand sends to everyone or to some topics, and people who never chose still get everything. The clearest for readers and in the brand’s own words, but each brand has to write its topics.',
				mobbin: [
					{
						app: '1Password',
						url: 'https://mobbin.com/screens/9fae8e29-e77b-43c2-b467-024cf1f3b6db',
						taken: 'One bordered list of topics, each a checkbox, a name and a line on what it is.'
					},
					{
						app: 'Square',
						url: 'https://mobbin.com/screens/212a7ddd-dea8-4458-8175-81e12c0c6198',
						taken: 'Everyone or a part of them as two cards, with the total audience under them.'
					},
					{
						app: 'Maze',
						url: 'https://mobbin.com/screens/a0e8e7e9-6f03-422f-aaa6-24786af0e4b9',
						taken: 'One control for all of it above the separate ones.'
					}
				]
			},
			{
				slug: 'option-2',
				title: 'Interests, once for every brand',
				summary:
					'The subscriber picks interests once, from a list Unicorn Email writes, and chooses which brands may use it. Brands set nothing up and pick from the same list when sending. The least work for everyone, but the words are general, and one list is shared with many brands.',
				mobbin: [
					{
						app: 'Etsy',
						url: 'https://mobbin.com/screens/73324e9a-8d31-41be-a056-3473c0b2c84f',
						taken: 'Interests as chips under plain headings, the chosen ones filled dark.'
					},
					{
						app: 'Amazon Alexa',
						url: 'https://mobbin.com/screens/9ec5821f-de9a-42b1-9f11-5733bbb0794a',
						taken: 'A real button for not now beside the main one, so nobody is pushed into it.'
					},
					{
						app: 'Klaviyo',
						url: 'https://mobbin.com/screens/e16e0914-cc25-4e76-ac06-27ae9f05caaa',
						taken: 'Each group’s size beside its name, and one estimated total.'
					}
				]
			},
			{
				slug: 'option-3',
				title: 'Ask, then save groups',
				summary:
					'A brand asks up to three questions of new followers, who can skip. In an Audience page it combines the answers into named groups, and sends to one by name. It says the most about an audience and is the only one that can combine answers, but it is the most work, and people who skip are left out of every group.',
				mobbin: [
					{
						app: 'SHEIN',
						url: 'https://mobbin.com/screens/94e1b45f-3940-4c14-9f7c-cc34649ac8fa',
						taken:
							'A few short questions on one card, each with its answers as buttons, and one Save.'
					},
					{
						app: 'Churnkey',
						url: 'https://mobbin.com/screens/b63b2aff-d7c2-4a77-bd50-73b17c4c7934',
						taken: 'Name the group first, then its conditions, each read as a sentence.'
					},
					{
						app: 'Fresha',
						url: 'https://mobbin.com/screens/fb239504-a608-4450-a84a-91a2ac5dc9ff',
						taken: 'Saved groups as a list to pick one from, each with a line on who is in it.'
					}
				]
			}
		]
	},
	{
		slug: '34-ab-subjects',
		title: 'A/B subjects',
		scope:
			'Trying two or three subjects on one promotion and comparing how many opened each, as totals only: writing them in the Publish panel, who gets which, and what the report says after.',
		persona: 'designer',
		status: 'reviewed',
		issue: 79,
		options: [
			{
				slug: 'option-1',
				title: 'Test on a few, winner to the rest',
				chosen: true,
				summary:
					'Part of the audience gets A or B, and after a few hours the one opened more goes to everyone else by itself. The better subject reaches most followers and nobody has to come back, but most of them get the promotion hours later, and a small brand has too few followers to test on.',
				mobbin: [
					{
						app: 'Kajabi',
						url: 'https://mobbin.com/screens/e7743fa1-4f85-4c35-9757-dff7a71b7722',
						taken:
							'One bar split into A, B and the winner’s part, and what goes out if it’s inconclusive.'
					},
					{
						app: 'beehiiv',
						url: 'https://mobbin.com/screens/1cad0c7c-06f9-4be5-a3a4-bcce26402b67',
						taken: 'The second subject opens right under the first, in the same panel.'
					},
					{
						app: 'HubSpot',
						url: 'https://mobbin.com/screens/c5b7f775-6430-4cac-96ee-1fdca1e4fe20',
						taken:
							'Only three settings: how many are in the test, how long it runs, and the fallback.'
					}
				]
			},
			{
				slug: 'option-2',
				title: 'Half and half',
				summary:
					'Everyone gets it at once, half with A and half with B, and the report says which was opened more. Nothing to set, nobody waits, and it works for the smallest brands. It teaches the brand for next time but can’t help this send: half get the weaker subject.',
				mobbin: [
					{
						app: 'Kit',
						url: 'https://mobbin.com/screens/f60e0adb-3b56-484b-b9a4-e7f47bd72d76',
						taken: 'Two labelled subject fields and nothing else to fill in.'
					},
					{
						app: 'Customer.io',
						url: 'https://mobbin.com/screens/5ce159ef-2b02-48d9-b5aa-94f74c313ee6',
						taken: 'An even 50/50, with each version’s share opened and the count under it.'
					},
					{
						app: 'Hootsuite',
						url: 'https://mobbin.com/screens/087e19fd-ca99-4e8f-8fd8-5766a90bf27f',
						taken: 'The two side by side, the same measures in the same order.'
					}
				]
			},
			{
				slug: 'option-3',
				title: 'Test, then you choose',
				summary:
					'Up to three subjects go to a small part of the audience, and the rest wait for the brand to choose one, seeing each as it looks in an inbox. The most control, but someone has to come back, and followers wait on them; after a day with no choice, A goes out.',
				mobbin: [
					{
						app: 'Klaviyo',
						url: 'https://mobbin.com/screens/5def8815-dfc9-43ae-9ff2-b383c9ed5625',
						taken: 'Choosing the winner by hand, with a last look that says the test ends there.'
					},
					{
						app: 'Customer.io',
						url: 'https://mobbin.com/screens/5ce159ef-2b02-48d9-b5aa-94f74c313ee6',
						taken: 'A button to pick a winner beside each version while the test runs.'
					},
					{
						app: 'Shopify',
						url: 'https://mobbin.com/screens/ec3bc76f-7f80-4bde-8a23-2f108149f0e0',
						taken: 'The share in the test beside about how many people that is.'
					}
				]
			}
		]
	},
	{
		slug: '35-recurring-campaigns',
		title: 'Recurring campaigns',
		scope:
			'Sending on a rhythm: setting it up, what goes out next, skipping, pausing and ending it, and what happens when there is nothing new to send.',
		persona: 'designer',
		status: 'reviewed',
		issue: 79,
		options: [
			{
				slug: 'option-1',
				title: 'One promotion on repeat',
				summary:
					'Repeating is a choice in the Publish panel, and the promotion goes out again on every date as last saved. The least to learn and to run, and right for something kept up to date. A date with nothing changed since the last one is skipped, so nobody gets the same thing twice, but the brand has to remember to edit.',
				mobbin: [
					{
						app: 'Midday',
						url: 'https://mobbin.com/screens/1e57a708-b16d-47f0-9810-b07dc9e34905',
						taken: 'The coming dates listed right under the settings, and how it ends.'
					},
					{
						app: 'HoneyBook',
						url: 'https://mobbin.com/screens/02b94ed9-700f-46e9-99cb-1ef82a1f32cd',
						taken:
							'One time or recurring as one choice in the side panel, its settings opening below.'
					},
					{
						app: 'PayPal',
						url: 'https://mobbin.com/screens/c21ea516-8c07-4850-b23b-11d911076096',
						taken: 'Only a start, how often, and never or after a number of times.'
					}
				]
			},
			{
				slug: 'option-2',
				title: 'A series you approve',
				chosen: true,
				summary:
					'A named series makes a new draft from the last issue some days before each date, and it goes out only once the brand approves it. Every issue is new and somebody has read it, but someone has to come back each time; without a yes nothing is sent and the draft waits for the next date.',
				mobbin: [
					{
						app: 'Xero',
						url: 'https://mobbin.com/screens/a9fd4294-4ac4-4d6f-94b6-cd3fd90634e1',
						taken: 'Each round is saved as a draft first, and approving is what lets it go.'
					},
					{
						app: 'Revolut Business',
						url: 'https://mobbin.com/screens/aa49498c-0d6f-4be5-96f3-60bba18a04df',
						taken:
							'A list of series, each with how often and the next date, and one open beside it.'
					},
					{
						app: 'Contra',
						url: 'https://mobbin.com/screens/765d853d-ab8a-4015-ae35-c90bb9fb8906',
						taken: 'The schedule repeated back in plain words before it starts.'
					}
				]
			},
			{
				slug: 'option-3',
				title: 'Regular times and a line-up',
				summary:
					'The brand picks its regular times and lines up finished promotions; each time takes the next one, on a calendar that shows the gaps. A month can be prepared in one afternoon and an empty time sends nothing, but it is the most to learn and to build, and a promotion tied to a date can slip when the order changes.',
				mobbin: [
					{
						app: 'Buffer',
						url: 'https://mobbin.com/screens/c1d2277e-00b7-4acc-aac0-19a548da5754',
						taken: 'Days switched on and off with a time each, and the queue filling the next ones.'
					},
					{
						app: 'Typefully',
						url: 'https://mobbin.com/screens/727da80d-c6e8-4a90-be51-659268a29937',
						taken: 'Empty times drawn on the calendar as faint outlines among the filled ones.'
					},
					{
						app: 'Hootsuite',
						url: 'https://mobbin.com/screens/8f8a2fdb-0356-4437-9847-50d5e121f771',
						taken: 'A week read across, each send a small card under its day.'
					}
				]
			}
		]
	},
	{
		slug: '36-plans',
		title: 'Plans, limits and billing',
		scope:
			'What a brand pays and gets: followers, sends a month and team seats, how much is used, changing it, and what happens at a limit.',
		persona: 'designer',
		status: 'reviewed',
		issue: 78,
		options: [
			{
				slug: 'option-1',
				title: 'Three plans side by side',
				chosen: true,
				summary:
					'Three fixed plans, each with its own followers, sends and seats, under what the brand has used so far. The bill is the same every month and the plans are easy to compare, but a brand that runs out of one thing has to buy more of all three.',
				mobbin: [
					{
						app: 'Jasper',
						url: 'https://mobbin.com/screens/bfd8e944-973b-4452-8552-7ffe9dfffc82',
						taken: 'What is used of each limit first, and the plans right below on the same page.'
					},
					{
						app: 'Kajabi',
						url: 'https://mobbin.com/screens/328744fa-7f77-4991-a1bb-ac62d6ce1bfd',
						taken: 'A bar for every limit, with what remains in words and the full ones in red.'
					},
					{
						app: 'Proton',
						url: 'https://mobbin.com/screens/a2e721e7-315b-4555-bfb8-229ab8be1b01',
						taken: 'At a limit, the way to go on without paying is offered beside the upgrade.'
					}
				]
			},
			{
				slug: 'option-2',
				title: 'One price that follows your followers',
				summary:
					'One plan whose price depends only on how many people follow the brand, rising by itself up to a most the owner sets. Sends and seats are the same for everyone. Nothing to compare, and nobody is stopped for growing, but the bill can change and a brand that rarely writes pays the same as one that writes daily.',
				mobbin: [
					{
						app: 'ManyChat',
						url: 'https://mobbin.com/screens/904d49ff-b2b2-4e0d-8a64-d3097cf6b59e',
						taken:
							'A price set by the size of the audience, and the owner’s own limit on how far it goes.'
					},
					{
						app: 'Seline',
						url: 'https://mobbin.com/screens/63d576de-38cd-4246-9971-a73d8cb57d71',
						taken: 'One plan with a slider, the size and the price in large type above it.'
					},
					{
						app: 'Amplitude',
						url: 'https://mobbin.com/screens/ddb6e909-526f-418f-b998-21e2a3dd97f8',
						taken: 'What you have now said right under the slider, so the choice has a reference.'
					}
				]
			},
			{
				slug: 'option-3',
				title: 'Free to start, add what you need',
				summary:
					'Every brand has the same free allowance and buys more followers, sends or seats separately. A brand pays only for what it runs out of, and can add it at that moment, even for one month, but there are three things to watch and the bill is the hardest to guess before starting.',
				mobbin: [
					{
						app: 'MagicPath',
						url: 'https://mobbin.com/screens/e8e3bf36-4fc4-4cf4-8417-4c37177470ad',
						taken:
							'Minus and plus beside each extra, what one step holds and costs, and the sum below.'
					},
					{
						app: 'Tailscale',
						url: 'https://mobbin.com/screens/79594632-a8ef-4309-a9ce-e779c6c38ea5',
						taken: 'The total a month and when it next renews side by side, beside the quantities.'
					},
					{
						app: 'Vimeo',
						url: 'https://mobbin.com/screens/32dff193-47e3-4f84-a606-f5e4455d443d',
						taken:
							'Adding more in a small dialog where it ran out, with today’s amount apart from later’s.'
					}
				]
			}
		]
	},
	{
		slug: '37-update-published',
		title: 'Updating a published promotion',
		scope:
			'Changing a promotion that has already gone out without sending it again: choosing between updating and sending again, the Promotions page, and what readers are told.',
		persona: 'designer',
		status: 'reviewed',
		issue: 23,
		options: [
			{
				slug: 'option-1',
				title: 'Choose in the Publish panel',
				chosen: true,
				summary:
					'The Publish panel asks one question once a sent promotion has been changed: update the copy people have, or send a new one. Each choice says what followers will notice, so it is the hardest to get wrong, but it takes one more click.',
				mobbin: [
					{
						app: 'Kajabi',
						url: 'https://mobbin.com/screens/5a66e666-c332-4373-9e2d-47095450d82a',
						taken:
							'Publishing the page and emailing people shown as two separate things in one panel.'
					},
					{
						app: 'Patreon',
						url: 'https://mobbin.com/screens/d6421ccb-7327-464b-b4ec-3d9d7e11d2ad',
						taken: 'Whether people are notified is its own choice, with a line on what it does.'
					},
					{
						app: 'Quartz',
						url: 'https://mobbin.com/screens/d7627781-a783-4ce6-bd9e-f13eceec14c6',
						taken: 'The reader’s “Updated” date as quiet text in the line under the title.'
					}
				]
			},
			{
				slug: 'option-2',
				title: 'One Update button',
				summary:
					'After sending, Publish becomes Update, in the editor and on the Promotions page, and one press does it. Sending again is in the menu beside it. It is the quickest, but nothing asks first, so an unfinished change can go live by accident.',
				mobbin: [
					{
						app: 'Webflow',
						url: 'https://mobbin.com/screens/ae2d9c22-341d-43cb-858c-b2e4eb994ab1',
						taken: 'Publish with an arrow beside it, and when it last went live shown right there.'
					},
					{
						app: 'Craft',
						url: 'https://mobbin.com/screens/2c228896-7447-4b0b-ab65-4422d47febbd',
						taken: 'The button itself says it is live, and a short message confirms the update.'
					},
					{
						app: 'Superhuman Docs',
						url: 'https://mobbin.com/screens/bfed088b-0f64-4644-8546-ed91586e5326',
						taken: 'The reader’s note as its own line above the text, with who changed it and when.'
					}
				]
			},
			{
				slug: 'option-3',
				title: 'Compare, then update',
				summary:
					'What followers have and the new version side by side, with an optional line telling readers what changed, and a list of every version to go back to. It is the safest and most open, but the most work for a typo and the largest to build.',
				mobbin: [
					{
						app: 'Semrush',
						url: 'https://mobbin.com/screens/ed82aafc-c4dc-442d-87fc-359f7347f940',
						taken:
							'The original and the new version side by side, with one button to go on with the new.'
					},
					{
						app: 'Framer',
						url: 'https://mobbin.com/screens/6074cf77-b523-4ee5-8046-c7f108612cf6',
						taken: 'Every version in a list with who made it and when, and a mark on the live one.'
					},
					{
						app: 'Fibery',
						url: 'https://mobbin.com/screens/714aa790-1b39-4ef7-ab48-9402ebeb7aea',
						taken: 'Putting an older version back from the same list.'
					}
				]
			}
		]
	},
	{
		slug: '38-moderators',
		title: 'Moderators',
		scope:
			'Sharing the work of answering reports: a brand’s own Moderator inbox for minor reports, all brands for Unicorn Email’s Site Moderators, and giving people either role on Team and Users.',
		persona: 'designer',
		status: 'reviewed',
		issue: 64,
		options: [
			{
				slug: 'option-1',
				title: 'Works like your inbox',
				summary:
					'Reports sit in a list on the left and the chosen one opens beside it with its history and an answer box, as in the Inbox. It shows what’s waiting and the details together, and works for one report or thirty, but the promotion itself is a click away.',
				mobbin: [
					{
						app: 'Gorgias',
						url: 'https://mobbin.com/screens/3dc49cfa-55d8-4bc7-9d95-b19b93451711',
						taken:
							'A narrow list beside the open ticket, whose history says when it was closed and reopened.'
					},
					{
						app: 'Plain',
						url: 'https://mobbin.com/screens/e033237e-d023-4678-9e56-be551b39dc08',
						taken: 'Each row says what it is, how it stands and how old it is, without opening it.'
					},
					{
						app: 'Aboard',
						url: 'https://mobbin.com/screens/869bdacb-44bf-40a7-9437-3fc11985bf50',
						taken: 'A report from someone who isn’t named, with its answer box right under it.'
					}
				]
			},
			{
				slug: 'option-2',
				title: 'One at a time',
				summary:
					'Today’s Moderation page, for brands too: the reported promotion fills the page, the answer sits beside it, and settling one moves on to the next. It is the quickest through a pile and the least change, but it never shows everything at once or what was closed before.',
				mobbin: [
					{
						app: 'Reddit',
						url: 'https://mobbin.com/screens/c20fd251-fbfe-471b-b3a4-c0175cf1ada4',
						taken:
							'The reason readers gave shown on the reported thing itself, with the decisions under it.'
					},
					{
						app: 'Pinterest',
						url: 'https://mobbin.com/screens/9b93318e-7497-4ada-bf8d-05e876d34b32',
						taken: 'What it’s about stays in view while you deal with what people said.'
					},
					{
						app: 'Buffer',
						url: 'https://mobbin.com/screens/af871c1d-00d1-4c74-a4a4-87ae2e9455c8',
						taken:
							'What’s wrong as a band across the top of the post itself, with the way to fix it.'
					}
				]
			},
			{
				slug: 'option-3',
				title: 'A table by deadline',
				summary:
					'Every report as a row, the one that runs out soonest first, with tabs for open, closed and with Unicorn Email; a row opens in a sheet. It is the best overview of what the team did, but the most to take in for a brand with one report.',
				mobbin: [
					{
						app: 'Slite',
						url: 'https://mobbin.com/screens/0770c989-07b5-49e9-9e8d-a5fd038dc496',
						taken:
							'Reported and solved as tabs over one table, and a second switch for whose they are.'
					},
					{
						app: 'Circle',
						url: 'https://mobbin.com/screens/d695963e-5465-44f1-8a86-171fd1f7c121',
						taken:
							'A Moderation page with its counts on the tabs and the number of reports as a column.'
					},
					{
						app: 'Linear',
						url: 'https://mobbin.com/screens/212fda35-366e-4dc0-a1d1-3b679659d6ab',
						taken:
							'Calm one-line rows with the due date at the end, and the details beside the list.'
					}
				]
			},
			{
				slug: 'chosen',
				title: 'Option 1, with tabs and a search',
				chosen: true,
				summary:
					'The owner’s pick: option 1 with All, Open and Closed as tabs over the list, starting on Open, and a search by name or email on Users.',
				mobbin: [
					{
						app: 'Gorgias',
						url: 'https://mobbin.com/screens/3dc49cfa-55d8-4bc7-9d95-b19b93451711',
						taken:
							'A narrow list beside the open ticket, whose history says when it was closed and reopened.'
					},
					{
						app: 'Plain',
						url: 'https://mobbin.com/screens/e033237e-d023-4678-9e56-be551b39dc08',
						taken: 'Each row says what it is, how it stands and how old it is, without opening it.'
					},
					{
						app: 'Aboard',
						url: 'https://mobbin.com/screens/869bdacb-44bf-40a7-9437-3fc11985bf50',
						taken: 'A report from someone who isn’t named, with its answer box right under it.'
					}
				]
			}
		]
	}
];
