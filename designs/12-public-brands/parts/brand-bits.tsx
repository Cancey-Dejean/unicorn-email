'use client';

// Small pieces every option shares: the category filter and the empty state of a brand with no
// public emails.
import { MailIcon } from 'lucide-react';
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle
} from '@/components/ui/empty';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { cn } from '@/lib/utils';
import { brandCategories, type Brand } from './brands-data';
import type { BrandsState } from './brands-state';

const all = 'All';

export function CategoryChips({ state, className }: { state: BrandsState; className?: string }) {
	return (
		<ToggleGroup
			variant="outline"
			size="sm"
			spacing={0}
			value={[state.category ?? all]}
			onValueChange={(value) => value[0] && state.setCategory(value[0] === all ? null : value[0])}
			aria-label="Category"
			className={cn('flex-wrap', className)}
		>
			{[all, ...brandCategories].map((option) => (
				<ToggleGroupItem key={option} value={option}>
					{option}
				</ToggleGroupItem>
			))}
		</ToggleGroup>
	);
}

export function NoPublicEmails({ brand, className }: { brand: Brand; className?: string }) {
	return (
		<Empty className={className}>
			<EmptyHeader>
				<EmptyMedia variant="icon">
					<MailIcon />
				</EmptyMedia>
				<EmptyTitle>No public emails yet</EmptyTitle>
				<EmptyDescription>
					{brand.name} hasn’t made any emails public. Follow them to get what they send.
				</EmptyDescription>
			</EmptyHeader>
		</Empty>
	);
}
