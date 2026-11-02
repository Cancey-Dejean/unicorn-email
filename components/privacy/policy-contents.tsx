'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';

/** The list beside the policy (design 14), marking the section last jumped to. */
export function PolicyContents({ sections }: { sections: { id: string; title: string }[] }) {
	const [current, setCurrent] = useState(sections[0].id);
	return (
		<nav aria-label="On this page" className="lg:sticky lg:top-10 lg:self-start">
			<ul className="space-y-0.5 text-sm">
				{sections.map((section) => (
					<li key={section.id}>
						<a
							href={`#${section.id}`}
							onClick={() => setCurrent(section.id)}
							aria-current={current === section.id ? 'location' : undefined}
							className={cn(
								'block rounded-md px-2 py-1 text-muted-foreground hover:bg-muted',
								current === section.id && 'bg-muted font-medium text-foreground'
							)}
						>
							{section.title}
						</a>
					</li>
				))}
			</ul>
		</nav>
	);
}
