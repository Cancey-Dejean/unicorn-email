'use client';

// The promotions table with status tabs and search above it (options 1 and chosen).
import { SearchIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow
} from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
	countByStatus,
	formatCount,
	publicationStatuses,
	studioPromotions,
	type PublicationStatus,
	type StudioPromotion
} from '@/designs/mock/studio';
import { PromotionActions } from './promotion-actions';
import { StatusBadge, statusInfo } from './status-badge';

export type StatusFilter = PublicationStatus | 'all';

const isFilter = (value: unknown): value is StatusFilter =>
	value === 'all' || publicationStatuses.some((s) => s === value);

export function StatusFilterBar({
	filter,
	onFilterChange,
	query,
	onQueryChange
}: {
	filter: StatusFilter;
	onFilterChange: (filter: StatusFilter) => void;
	query?: string;
	onQueryChange?: (query: string) => void;
}) {
	return (
		<div className="flex flex-wrap items-center gap-2 border-b px-4 py-3 lg:px-6">
			<Tabs value={filter} onValueChange={(value) => isFilter(value) && onFilterChange(value)}>
				<TabsList aria-label="Status" className="h-auto flex-wrap">
					<TabsTrigger value="all">
						All <Badge variant="secondary">{studioPromotions.length}</Badge>
					</TabsTrigger>
					{publicationStatuses.map((status) => (
						<TabsTrigger key={status} value={status}>
							{statusInfo[status].label}
							<Badge variant="secondary">{countByStatus(status)}</Badge>
						</TabsTrigger>
					))}
				</TabsList>
			</Tabs>
			<div className="relative ms-auto">
				<SearchIcon className="absolute start-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
				<Input
					className="h-8 w-52 ps-7"
					placeholder="Search promotions"
					aria-label="Search promotions"
					value={query}
					onChange={onQueryChange ? (event) => onQueryChange(event.target.value) : undefined}
				/>
			</div>
		</div>
	);
}

export function PromotionsTable({ rows }: { rows: StudioPromotion[] }) {
	return (
		<Table>
			<TableHeader>
				<TableRow>
					<TableHead className="ps-4 lg:ps-6">Promotion</TableHead>
					<TableHead>Status</TableHead>
					<TableHead className="max-lg:hidden">When</TableHead>
					<TableHead className="text-end max-md:hidden">Audience</TableHead>
					<TableHead className="text-end max-md:hidden">Delivered</TableHead>
					<TableHead className="w-10 pe-4">
						<span className="sr-only">Actions</span>
					</TableHead>
				</TableRow>
			</TableHeader>
			<TableBody>
				{rows.length === 0 ? (
					<TableRow className="hover:bg-transparent">
						<TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
							No promotions match.
						</TableCell>
					</TableRow>
				) : null}
				{rows.map((promotion) => (
					<TableRow key={promotion.id}>
						<TableCell className="max-w-0 ps-4 lg:ps-6">
							<span className="block truncate font-medium">{promotion.title}</span>
							{promotion.note ? (
								<span className="block truncate text-xs text-muted-foreground">
									{promotion.note}
								</span>
							) : null}
						</TableCell>
						<TableCell>
							<StatusBadge status={promotion.status} />
						</TableCell>
						<TableCell className="text-muted-foreground max-lg:hidden">{promotion.when}</TableCell>
						<TableCell className="text-end tabular-nums max-md:hidden">
							{formatCount(promotion.audience)}
						</TableCell>
						<TableCell className="text-end tabular-nums max-md:hidden">
							{formatCount(promotion.delivered)}
						</TableCell>
						<TableCell className="pe-4">
							<PromotionActions promotion={promotion} />
						</TableCell>
					</TableRow>
				))}
			</TableBody>
		</Table>
	);
}
