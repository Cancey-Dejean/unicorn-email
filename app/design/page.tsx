import Link from 'next/link';
import { Suspense } from 'react';
import { Button } from '@/components/ui/button';
import { DesignIndex } from './design-index';

export default function DesignsPage() {
	return (
		<main className="mx-auto w-full max-w-5xl px-4 py-12">
			<h1 className="text-2xl font-semibold">Unicorn Email · Designs</h1>
			<p className="mt-2 max-w-2xl text-muted-foreground">
				Each screen group gets three options built with React and shadcn/ui, grounded in Mobbin
				research. The product owner picks one or a mix before the screen is built in the app.
			</p>
			<p className="mt-3">
				<Button
					variant="outline"
					size="sm"
					nativeButton={false}
					render={<Link href="/design/promotions" />}
				>
					Sample promotions in the sandboxed frame
				</Button>
			</p>
			{/* The persona filter reads the URL, which Cache Components renders inside a boundary. */}
			<Suspense>
				<DesignIndex />
			</Suspense>
		</main>
	);
}
