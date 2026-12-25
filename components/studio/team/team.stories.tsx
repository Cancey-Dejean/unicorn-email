import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { FakeConvex } from '@/.storybook/fake-convex';
import { Team } from './team';

// The studio's Team page (issue 69), as the owner and as a designer.

const members = [
	{ userId: 'sam', name: 'Sam Okafor', email: 'sam@example.com', role: 'owner' },
	{ userId: 'jordan', name: 'Jordan Lee', email: 'jordan@example.com', role: 'designer' },
	{ userId: 'ines', name: 'Ines Okafor', email: 'ines@example.com', role: 'moderator' },
	{
		userId: 'long',
		name: 'Maximiliana Featherstonehaugh-Cholmondeley',
		email: 'maximiliana.featherstonehaugh-cholmondeley@workshop.example.com',
		role: 'publisher_admin'
	}
];

function Page({ you, canManage }: { you: string; canManage: boolean }) {
	return (
		<FakeConvex
			signedIn
			answers={{
				'studio:publishers': [{ _id: 'alder-oak', name: 'Alder & Oak', slug: 'alder-oak' }],
				'team:team': {
					name: 'Alder & Oak',
					yourRole: canManage ? 'owner' : 'designer',
					canManage,
					members: members.map((m) => ({
						...m,
						joinedAt: Date.UTC(2026, 9, 24, 12),
						you: m.userId === you
					})),
					invites: []
				}
			}}
		>
			<Team />
		</FakeConvex>
	);
}

const meta = { title: 'Studio/Team', component: Page } satisfies Meta<typeof Page>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Owner: Story = { args: { you: 'sam', canManage: true } };
export const Designer: Story = { args: { you: 'jordan', canManage: false } };
