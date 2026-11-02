import Link from 'next/link';

export function PrivacyLink({ children = 'Privacy policy' }: { children?: React.ReactNode }) {
	return (
		<Link href="/privacy" className="underline underline-offset-2 hover:text-foreground">
			{children}
		</Link>
	);
}
