import type { Metadata } from 'next';
import { Suspense } from 'react';
import { JoinPage } from '@/components/team/join-page';

export const metadata: Metadata = {
	title: 'Join a team · Unicorn Email',
	robots: { index: false, follow: false }
};

// The link in a team invite email (issue 69, design 21): who invited you, to which publisher, as
// what, and Join. Open signed out too: someone new signs up and comes back here.
export default function JoinTeamPage({ params }: PageProps<'/join/[token]'>) {
	return (
		<Suspense>
			<Join params={params} />
		</Suspense>
	);
}

async function Join({ params }: Pick<PageProps<'/join/[token]'>, 'params'>) {
	return <JoinPage token={(await params).token} />;
}
