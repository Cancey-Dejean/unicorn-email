'use client';

import { CheckIcon, LayersIcon } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { isBuilt } from '@/designs/built';
import { personaLabels, statusLabels, type DesignGroup } from '@/designs/registry';

const label = (slug: string) =>
	slug === 'chosen' ? 'Chosen mix' : slug.replace('option-', 'Option ');

/**
 * Viewer chrome, not part of the design: a small tab on the left edge, clear of the designs' own
 * controls, for moving between a group's options.
 */
export function OptionSwitcher({ group, current }: { group: DesignGroup; current: string }) {
	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				render={
					<Button
						variant="outline"
						size="icon-sm"
						className="fixed start-0 top-1/2 z-50 -translate-y-1/2 rounded-s-none border-s-0 shadow-lg"
						aria-label={`Design options: ${label(current)}`}
						title="Design options"
					/>
				}
			>
				<LayersIcon />
			</DropdownMenuTrigger>
			<DropdownMenuContent align="center" side="right" className="w-72">
				<DropdownMenuGroup>
					<DropdownMenuLabel>
						<span className="block text-foreground">{group.title}</span>
						<span className="block text-xs font-normal">
							{personaLabels[group.persona]} · {statusLabels[group.status]}
						</span>
					</DropdownMenuLabel>
				</DropdownMenuGroup>
				<DropdownMenuSeparator />
				{group.options
					.filter((option) => isBuilt(group.slug, option.slug))
					.map((option) => (
						<DropdownMenuItem
							key={option.slug}
							render={
								<Link
									href={`/design/${group.slug}/${option.slug}`}
									aria-current={option.slug === current ? 'page' : undefined}
								/>
							}
						>
							<span className="min-w-0 flex-1">
								<span className="block text-xs text-muted-foreground">
									{label(option.slug)}
									{option.chosen ? ' · Chosen' : ''}
								</span>
								<span className="block truncate">{option.title}</span>
							</span>
							{option.slug === current ? <CheckIcon /> : null}
						</DropdownMenuItem>
					))}
				<DropdownMenuSeparator />
				<DropdownMenuItem render={<Link href="/design" />}>All designs</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
