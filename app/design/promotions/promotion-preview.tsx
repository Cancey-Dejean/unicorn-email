'use client';

import { ArrowLeftIcon } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { PromotionFrame } from '@/components/promotion-frame';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { cn } from '@/lib/utils';
import { frameTitle, promotionList } from '@/designs/mock/data';

// Container widths the same promotion has to work at.
const widths = [
	{ value: 'mobile', label: 'Mobile', className: 'w-[375px]' },
	{ value: 'pane', label: 'Pane', className: 'w-[520px]' },
	{ value: 'tablet', label: 'Tablet', className: 'w-[768px]' },
	{ value: 'full', label: 'Full', className: 'w-full' }
];

export function PromotionPreview() {
	const [slug, setSlug] = useState(promotionList[0].slug);
	const [width, setWidth] = useState('pane');

	const promotion = promotionList.find((p) => p.slug === slug) ?? promotionList[0];
	const widthClass = widths.find((w) => w.value === width)?.className ?? 'w-full';

	return (
		<div className="flex h-svh flex-col">
			<header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b px-4 py-2">
				<Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/design" />}>
					<ArrowLeftIcon /> Designs
				</Button>
				<h1 className="font-medium">Sample promotions</h1>
				<ToggleGroup
					variant="outline"
					size="sm"
					value={[width]}
					onValueChange={(value) => value[0] && setWidth(value[0])}
					aria-label="Preview width"
					className="ms-auto"
				>
					{widths.map((option) => (
						<ToggleGroupItem key={option.value} value={option.value}>
							{option.label}
						</ToggleGroupItem>
					))}
				</ToggleGroup>
			</header>

			<div className="flex min-h-0 flex-1">
				<nav aria-label="Promotions" className="w-72 shrink-0 overflow-y-auto border-e p-2">
					{promotionList.map((item) => (
						<button
							key={item.slug}
							type="button"
							aria-current={item.slug === slug ? 'true' : undefined}
							className={cn(
								'block w-full rounded-md px-3 py-2 text-start text-sm hover:bg-accent/60',
								item.slug === slug && 'bg-accent'
							)}
							onClick={() => setSlug(item.slug)}
						>
							<span className="flex items-center gap-2 text-xs text-muted-foreground">
								{item.publisher.name}
								<Badge variant="outline" className="ms-auto">
									{item.authoredWith === 'tailwind' ? 'Tailwind' : 'CSS'}
								</Badge>
							</span>
							<span className="mt-0.5 block font-medium">{item.title}</span>
						</button>
					))}
				</nav>

				<main className="flex min-w-0 flex-1 justify-center overflow-x-auto bg-muted p-4">
					<div
						className={cn(
							'h-full max-w-full shrink-0 overflow-hidden rounded-lg border shadow-xs',
							widthClass
						)}
					>
						{/* Keyed so switching promotions mounts a fresh frame. */}
						<PromotionFrame
							key={promotion.slug}
							promotion={promotion}
							title={frameTitle(promotion)}
						/>
					</div>
				</main>
			</div>
		</div>
	);
}
