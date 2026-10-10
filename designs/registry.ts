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

export type DesignGroup = {
	/** Folder name under `designs/`. */
	slug: string;
	title: string;
	issue: number;
	options: DesignOption[];
};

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
	}
];
