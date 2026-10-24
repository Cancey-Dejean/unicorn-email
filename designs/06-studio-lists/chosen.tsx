'use client';

// 06 Studio lists · CHOSEN: option 3's dashboard, option 1's Promotions table, option 2's
// Templates gallery
//
// Mobbin references (researched through the Mobbin MCP):
// - Customer.io — https://mobbin.com/screens/9961305a-c801-43f8-8917-1f2ce43923a2
//   Taken (dashboard): each row carries its own next step in words and as a button.
// - HubSpot — https://mobbin.com/screens/7fe0cf1e-1fce-4f85-91d2-682df359ca83
//   Taken (promotions): status tabs with counts across the top of the table, search beside them.
// - Outseta — https://mobbin.com/screens/804d7517-45f2-4592-b486-b73f3c919817
//   Taken (promotions): a plain table with a status badge column and delivery numbers.
// - HoneyBook — https://mobbin.com/screens/6a7d2011-d1bc-4e81-aecb-42bf77c4d34a
//   Taken (templates): a thumbnail grid with the name and a "…" menu under each.
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { countByStatus, studioPromotions } from '@/designs/mock/studio';
import { dashboardSections, FollowerStrip } from './parts/dashboard';
import { NextStepSections } from './parts/next-step-rows';
import { PromotionsTable, StatusFilterBar, type StatusFilter } from './parts/promotions-table';
import { StudioShell } from './parts/studio-shell';
import { StudioActions, type StudioSurface } from './parts/studio-tabs';
import { TemplateGallery } from './parts/template-gallery';

export default function ChosenStudioLists() {
	const [surface, setSurface] = useState<StudioSurface>('Dashboard');
	const [filter, setFilter] = useState<StatusFilter>('all');
	const [query, setQuery] = useState('');

	// Promotions: one table, filtered by status tab and search.
	const filtered = studioPromotions.filter(
		(p) =>
			(filter === 'all' || p.status === filter) &&
			p.title.toLowerCase().includes(query.trim().toLowerCase())
	);

	return (
		<StudioShell title={surface} actions={<StudioActions value={surface} onChange={setSurface} />}>
			{surface === 'Dashboard' ? (
				// Grouped by how soon each promotion needs the designer.
				<div className="mx-auto max-w-4xl p-4 lg:p-8">
					<FollowerStrip />
					<NextStepSections sections={dashboardSections} />
					<p className="mt-6 text-sm">
						<Button variant="link" className="h-auto p-0" onClick={() => setSurface('Promotions')}>
							See all {studioPromotions.length} promotions, including {countByStatus('published')}{' '}
							published
						</Button>
					</p>
				</div>
			) : surface === 'Promotions' ? (
				<>
					<StatusFilterBar
						filter={filter}
						onFilterChange={setFilter}
						query={query}
						onQueryChange={setQuery}
					/>
					<PromotionsTable rows={filtered} />
				</>
			) : (
				<TemplateGallery />
			)}
		</StudioShell>
	);
}
