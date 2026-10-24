// Spike for ADR-001: sign in with Clerk, then ask Convex who it thinks you are.
// Removed once the real route groups exist (issue 33).
import type { Metadata } from 'next';
import { authConfigured } from '@/lib/config';
import { Handshake } from './handshake';

export const metadata: Metadata = { title: 'Auth handshake spike' };

export default function AuthSpikePage() {
	return (
		<main className="mx-auto grid max-w-xl gap-6 p-6">
			<h1 className="text-xl font-semibold">Clerk → Convex handshake</h1>
			{authConfigured ? (
				<Handshake />
			) : (
				<p className="text-muted-foreground">
					Clerk and Convex are not configured. Copy <code>.env.example</code> to{' '}
					<code>.env.local</code> and fill it in.
				</p>
			)}
		</main>
	);
}
