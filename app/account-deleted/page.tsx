import { CheckCircle2Icon } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export const metadata: Metadata = { title: 'Account deleted · Unicorn Email' };

// Where deleting an account ends (design 13), signed out, so it is open to everyone.
export default function AccountDeleted() {
	return (
		<main className="grid min-h-svh place-items-center p-4 text-center">
			<div className="grid max-w-sm justify-items-center gap-3">
				<CheckCircle2Icon className="size-8 text-muted-foreground" aria-hidden />
				<h1 className="text-xl font-semibold">Your account is deleted</h1>
				<p className="text-sm text-muted-foreground">
					Your name, email address and inbox are gone. Thanks for reading.
				</p>
				<Button variant="outline" nativeButton={false} render={<Link href="/" />}>
					Go to Unicorn Email
				</Button>
			</div>
		</main>
	);
}
