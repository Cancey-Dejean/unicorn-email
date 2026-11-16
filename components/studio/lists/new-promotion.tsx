'use client';

// New promotion in the studio's header: opens the full-page picker (issue 70, design 22), where
// a promotion starts from a starter, a template, a past promotion or nothing.
import { PlusIcon } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { newPromotionHref } from '@/lib/studio';

export function NewPromotionButton() {
	return (
		<Button
			size="sm"
			className="shrink-0"
			nativeButton={false}
			render={<Link href={newPromotionHref()} />}
		>
			<PlusIcon />
			<span className="max-sm:sr-only">New promotion</span>
		</Button>
	);
}
