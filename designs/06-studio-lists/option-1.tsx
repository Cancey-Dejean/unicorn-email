'use client';

// 06 Studio lists · Option 1: Stat cards and tables
//
// Built on the shadcn/ui dashboard-01 block: its stat cards and table layout.
//
// Mobbin references (researched through the Mobbin MCP):
// - HubSpot — https://mobbin.com/screens/7fe0cf1e-1fce-4f85-91d2-682df359ca83
//   Taken: status tabs across the top of the table (All, Drafts, Scheduled, Sent), search under
//   them, and row actions that appear beside the name.
// - Outseta — https://mobbin.com/screens/804d7517-45f2-4592-b486-b73f3c919817
//   Taken: a plain table with a status badge column, send time and delivery numbers.
import { CopyIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow
} from '@/components/ui/table';
import {
	countByStatus,
	formatCount,
	studioPromotions,
	studioPublisher,
	templates
} from '@/designs/mock/studio';
import { PromotionsTable, StatusFilterBar, type StatusFilter } from './parts/promotions-table';
import { StudioShell } from './parts/studio-shell';
import { StudioActions, type StudioSurface } from './parts/studio-tabs';
import { TemplateThumb } from './parts/template-thumb';

const stats = [
	{ label: 'Followers', value: formatCount(studioPublisher.followers), note: '+212 this month' },
	{ label: 'Published this month', value: '6', note: '18,120 delivered on average' },
	{ label: 'Scheduled', value: String(countByStatus('scheduled')), note: 'Next goes out Oct 14' },
	{ label: 'Drafts', value: String(countByStatus('draft')), note: '1 has checks to fix' }
];

export default function StatCardsAndTables() {
	const [surface, setSurface] = useState<StudioSurface>('Dashboard');
	const [filter, setFilter] = useState<StatusFilter>('all');
	const filtered = studioPromotions.filter((p) => filter === 'all' || p.status === filter);

	return (
		<StudioShell title={surface} actions={<StudioActions value={surface} onChange={setSurface} />}>
			{surface === 'Dashboard' ? (
				<div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
					<div className="grid grid-cols-1 gap-4 px-4 lg:px-6 @xl/main:grid-cols-2 @5xl/main:grid-cols-4">
						{stats.map((stat) => (
							<Card key={stat.label} className="@container/card">
								<CardHeader>
									<CardDescription>{stat.label}</CardDescription>
									<CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
										{stat.value}
									</CardTitle>
								</CardHeader>
								<CardFooter className="text-sm text-muted-foreground">{stat.note}</CardFooter>
							</Card>
						))}
					</div>
					<section>
						<div className="flex items-center justify-between px-4 pb-2 lg:px-6">
							<h2 className="font-medium">Recent promotions</h2>
							<Button variant="link" size="sm" onClick={() => setSurface('Promotions')}>
								View all
							</Button>
						</div>
						<div className="border-y">
							<PromotionsTable rows={studioPromotions.slice(3, 8)} />
						</div>
					</section>
				</div>
			) : surface === 'Promotions' ? (
				<>
					<StatusFilterBar filter={filter} onFilterChange={setFilter} />
					<PromotionsTable rows={filtered} />
				</>
			) : (
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead className="ps-4 lg:ps-6">Template</TableHead>
							<TableHead className="max-md:hidden">Written in</TableHead>
							<TableHead className="text-end max-md:hidden">Used in</TableHead>
							<TableHead>Updated</TableHead>
							<TableHead className="pe-4 text-end">
								<span className="sr-only">Actions</span>
							</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{templates.map((template) => (
							<TableRow key={template.id}>
								<TableCell className="ps-4 lg:ps-6">
									<span className="flex items-center gap-3">
										<TemplateThumb template={template} className="w-20 shrink-0" />
										<span className="font-medium">{template.name}</span>
									</span>
								</TableCell>
								<TableCell className="text-muted-foreground max-md:hidden">
									{template.source.authoredWith === 'tailwind' ? 'Tailwind' : 'CSS'}
								</TableCell>
								<TableCell className="text-end tabular-nums max-md:hidden">
									{template.usedIn} promotions
								</TableCell>
								<TableCell className="text-muted-foreground">{template.updated}</TableCell>
								<TableCell className="pe-4 text-end">
									<Button variant="outline" size="sm">
										<CopyIcon />
										<span className="max-sm:sr-only">Duplicate</span>
									</Button>
								</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			)}
		</StudioShell>
	);
}
