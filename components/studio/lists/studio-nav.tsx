'use client';

// The studio's Dashboard, Promotions and Templates in the header, and New promotion (06). The
// design shows them as tabs; here they are links, so each list has its own URL.
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { planHref, studioSurfaces } from '@/lib/studio';
import { cn } from '@/lib/utils';
import { NewPromotionButton } from './new-promotion';
import { useStudioPublisher } from './use-studio-publisher';

export function StudioNav() {
	const pathname = usePathname();
	const plans = useStudioPublisher()?.plans;
	const surfaces = studioSurfaces.filter((surface) => plans || surface.href !== planHref);
	// On phones the links scroll sideways; keep the current one in view.
	const current = useRef<HTMLAnchorElement>(null);
	useEffect(() => {
		current.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
	}, [pathname, plans]);
	return (
		<>
			<nav aria-label="Studio" className="min-w-0 overflow-x-auto">
				<ul className="inline-flex h-8 items-center rounded-lg bg-muted p-[3px] text-muted-foreground">
					{surfaces.map((surface) => {
						const isCurrent = pathname === surface.href;
						return (
							<li key={surface.href} className="h-full">
								<Link
									ref={isCurrent ? current : undefined}
									href={surface.href}
									aria-current={isCurrent ? 'page' : undefined}
									className={cn(
										'inline-flex h-full items-center rounded-md px-2.5 text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 max-sm:px-1.5 max-sm:text-xs',
										isCurrent
											? 'bg-background text-foreground shadow-sm dark:bg-input/30'
											: 'hover:text-foreground'
									)}
								>
									{surface.title}
								</Link>
							</li>
						);
					})}
				</ul>
			</nav>
			<NewPromotionButton />
		</>
	);
}
