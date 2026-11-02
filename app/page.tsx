// What signed-out visitors see. Signed-in visitors never get here: `proxy.ts` sends them to
// their area (issue 33).
import { Brand } from '@/components/brand';
import { PrivacyLink } from '@/components/privacy/privacy-link';
import { Account } from './account';

export default function Home() {
	return (
		<main className="flex min-h-svh flex-col items-center justify-center gap-6 p-4">
			<Brand />
			<Account />
			<footer className="text-xs text-muted-foreground">
				<PrivacyLink>Privacy</PrivacyLink>
			</footer>
		</main>
	);
}
