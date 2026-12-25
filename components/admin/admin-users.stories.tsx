import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { FakeConvex } from '@/.storybook/fake-convex';
import { AdminUsers } from './admin-users';

// Users, for site admins: the switch that makes someone a Site Moderator, and one who is already.

const people = [
	{
		_id: 'u1',
		name: 'Ines Okafor',
		email: 'ines@example.com',
		joinedAt: Date.UTC(2026, 9, 1, 12),
		superAdmin: false
	},
	{
		_id: 'u2',
		name: 'Maximiliana Featherstonehaugh-Cholmondeley',
		email: 'maximiliana.featherstonehaugh-cholmondeley@workshop.example.com',
		joinedAt: Date.UTC(2026, 5, 18, 12),
		superAdmin: false
	}
];

function Page({ moderator }: { moderator: boolean }) {
	const users = people.map((p, i) => ({ ...p, siteModerator: moderator && i === 0 }));
	return (
		<FakeConvex
			signedIn
			answers={{
				'admin:users': { users, more: false },
				'admin:user': {
					...users[0],
					follows: 4,
					reportsMade: 1,
					memberships: [{ publisherId: 'alder-oak', name: 'Alder & Oak', role: 'moderator' }],
					moderatorSince: moderator
						? { granted: true, at: Date.UTC(2026, 9, 12, 12), by: 'Morgan Reyes' }
						: null,
					history: []
				}
			}}
		>
			<div className="flex h-svh flex-col">
				<AdminUsers />
			</div>
		</FakeConvex>
	);
}

const meta = { title: 'Admin/Users', component: Page } satisfies Meta<typeof Page>;
export default meta;
type Story = StoryObj<typeof meta>;

export const SiteModerator: Story = { args: { moderator: true } };
export const NotAModerator: Story = { args: { moderator: false } };
