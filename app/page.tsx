// Placeholder landing until the persona redirects exist (issue 33).
import { Brand } from '@/components/brand';
import { authConfigured } from '@/lib/config';
import { Account } from './account';

export default function Home() {
	return (
		<main className="flex min-h-svh flex-col items-center justify-center gap-6 p-4">
			<Brand />
			{authConfigured ? (
				<Account />
			) : (
				<p className="text-sm text-muted-foreground">Sign-in is not configured yet.</p>
			)}
		</main>
	);
}
