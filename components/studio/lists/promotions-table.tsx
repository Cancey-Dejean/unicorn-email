'use client';

// Promotions: one table with a tab per status and search above it (06, option 1's).
import { useQuery } from 'convex/react';
import { SearchIcon } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow
} from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { api } from '@/convex/_generated/api';
import { formatReceived } from '@/lib/inbox';
import { formatCount, type PublicationStatus } from '@/lib/studio';
import { PromotionActions } from './promotion-actions';
import { StatusBadge, statusInfo } from './status-badge';
import { useStudioPublisher } from './use-studio-publisher';
import { VisibilityBadge } from '../visibility';

type Filter = PublicationStatus | 'all';
const statuses = Object.keys(statusInfo) as PublicationStatus[];
const isFilter = (value: unknown): value is Filter =>
	value === 'all' || statuses.some((s) => s === value);

export function PromotionsList() {
	const publisher = useStudioPublisher();
	const promotions = useQuery(
		api.studio.promotions,
		publisher ? { publisherId: publisher._id } : 'skip'
	);
	const [filter, setFilter] = useState<Filter>('all');
	const [query, setQuery] = useState('');

	const rows = (promotions ?? []).filter(
		(p) =>
			(filter === 'all' || p.status === filter) &&
			p.title.toLowerCase().includes(query.trim().toLowerCase())
	);
	const count = (status: PublicationStatus) =>
		(promotions ?? []).filter((p) => p.status === status).length;

	return (
		<>
			<div className="flex flex-wrap items-center gap-2 border-b px-4 py-3 lg:px-6">
				<Tabs value={filter} onValueChange={(value) => isFilter(value) && setFilter(value)}>
					<TabsList aria-label="Status" className="h-auto flex-wrap">
						<TabsTrigger value="all">
							All <Badge variant="secondary">{promotions?.length ?? 0}</Badge>
						</TabsTrigger>
						{statuses.map((status) => (
							<TabsTrigger key={status} value={status}>
								{statusInfo[status].label}
								<Badge variant="secondary">{count(status)}</Badge>
							</TabsTrigger>
						))}
					</TabsList>
				</Tabs>
				<div className="relative ms-auto max-sm:w-full">
					<SearchIcon className="absolute start-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
					<Input
						type="search"
						className="h-8 w-52 ps-7 max-sm:w-full"
						placeholder="Search promotions"
						aria-label="Search promotions"
						value={query}
						onChange={(event) => setQuery(event.target.value)}
					/>
				</div>
			</div>
			{promotions === undefined ? (
				<div className="space-y-3 p-4 lg:px-6" aria-busy="true">
					<output className="sr-only">Loading promotions…</output>
					{[0, 1, 2].map((i) => (
						<Skeleton key={i} className="h-9" />
					))}
				</div>
			) : (
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead className="ps-4 lg:ps-6">Promotion</TableHead>
							<TableHead>Status</TableHead>
							<TableHead className="max-lg:hidden">When</TableHead>
							<TableHead className="text-end max-md:hidden">Delivered</TableHead>
							<TableHead className="max-sm:hidden">Who can see it</TableHead>
							<TableHead className="w-10 pe-4">
								<span className="sr-only">Actions</span>
							</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{rows.length === 0 ? (
							<TableRow className="hover:bg-transparent">
								<TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
									{promotions.length ? 'No promotions match.' : 'No promotions yet.'}
								</TableCell>
							</TableRow>
						) : null}
						{rows.map((promotion) => (
							<TableRow key={promotion._id}>
								<TableCell className="max-w-0 ps-4 lg:ps-6">
									<span className="block truncate font-medium">{promotion.title}</span>
								</TableCell>
								<TableCell>
									<StatusBadge status={promotion.status} />
								</TableCell>
								<TableCell className="text-muted-foreground max-lg:hidden">
									{promotion.status === 'published' ? 'Published' : 'Saved'}{' '}
									{formatReceived(promotion.updatedAt)}
								</TableCell>
								<TableCell className="text-end tabular-nums max-md:hidden">
									{promotion.status === 'published' ? formatCount(promotion.delivered) : '—'}
								</TableCell>
								<TableCell className="max-sm:hidden">
									<VisibilityBadge visibility={promotion.visibility} />
								</TableCell>
								<TableCell className="pe-4">
									<PromotionActions promotion={promotion} />
								</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			)}
		</>
	);
}
