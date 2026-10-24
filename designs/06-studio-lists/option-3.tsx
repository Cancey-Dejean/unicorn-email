'use client';

// 06 Studio lists · Option 3: What needs you, then everything else
//
// Mobbin references (researched through the Mobbin MCP):
// - Customer.io — https://mobbin.com/screens/9961305a-c801-43f8-8917-1f2ce43923a2
//   Taken: each row carries its own next step in words ("Campaign not started. Edit") instead of
//   only a status.
// - Eventbrite — https://mobbin.com/screens/34fb18b7-439b-4329-bab0-a7044bc68fa1
//   Taken: a short usage strip above the list, then rows with a thumbnail and status.
// - Kit — https://mobbin.com/screens/5a10bd07-3ec4-453c-b116-ca44f915d63e
//   Taken: templates shown with a large preview and two clear buttons beneath it.
import { CopyIcon } from 'lucide-react';
import { useState } from 'react';
import { PromotionFrame } from '@/components/promotion-frame';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { studioPromotions, templates, type PublicationStatus } from '@/designs/mock/studio';
import { dashboardSections, FollowerStrip } from './parts/dashboard';
import { NextStepSections, type RowSection } from './parts/next-step-rows';
import { statusInfo } from './parts/status-badge';
import { StudioShell } from './parts/studio-shell';
import { StudioActions, type StudioSurface } from './parts/studio-tabs';
import { TemplateThumb } from './parts/template-thumb';

const inStatus = (...statuses: PublicationStatus[]) =>
	studioPromotions.filter((p) => statuses.includes(p.status));

// Promotions lists every status, most urgent first.
const order: PublicationStatus[] = [
	'failed',
	'paused',
	'publishing',
	'scheduled',
	'draft',
	'published'
];
const promotionSections: RowSection[] = order.map((status) => ({
	title: statusInfo[status].label,
	rows: inStatus(status)
}));

export default function WhatNeedsYou() {
	const [surface, setSurface] = useState<StudioSurface>('Dashboard');
	const [templateId, setTemplateId] = useState(templates[0].id);
	const template = templates.find((t) => t.id === templateId) ?? templates[0];

	return (
		<StudioShell title={surface} actions={<StudioActions value={surface} onChange={setSurface} />}>
			{surface === 'Dashboard' ? (
				<div className="mx-auto max-w-4xl p-4 lg:p-8">
					<FollowerStrip />
					<NextStepSections sections={dashboardSections} />
				</div>
			) : surface === 'Promotions' ? (
				<div className="mx-auto max-w-4xl p-4 lg:p-8">
					<NextStepSections sections={promotionSections} />
				</div>
			) : (
				<div className="flex h-full">
					<ul className="w-full shrink-0 space-y-1 overflow-y-auto border-e p-2 md:w-80">
						{templates.map((item) => (
							<li key={item.id}>
								<button
									type="button"
									className={cn(
										'flex w-full items-center gap-3 rounded-lg p-2 text-start text-sm hover:bg-accent/60',
										item.id === template.id && 'bg-accent'
									)}
									aria-current={item.id === template.id ? 'true' : undefined}
									aria-label={item.name}
									onClick={() => setTemplateId(item.id)}
								>
									<TemplateThumb template={item} className="w-16 shrink-0" />
									<span className="min-w-0">
										<span className="block truncate font-medium">{item.name}</span>
										<span className="block text-xs text-muted-foreground">
											Updated {item.updated}
										</span>
									</span>
								</button>
							</li>
						))}
					</ul>
					<div className="hidden min-w-0 flex-1 flex-col md:flex">
						<div className="flex items-center gap-2 border-b px-4 py-2">
							<div className="min-w-0 flex-1">
								<h2 className="truncate font-medium">{template.name}</h2>
								<p className="text-xs text-muted-foreground">
									Written in {template.source.authoredWith === 'tailwind' ? 'Tailwind' : 'CSS'} ·
									used in {template.usedIn} promotions
								</p>
							</div>
							<Button variant="outline" size="sm">
								<CopyIcon /> Duplicate
							</Button>
							<Button size="sm">Use in a promotion</Button>
						</div>
						<div className="min-h-0 flex-1 bg-muted p-4">
							<div className="mx-auto h-full max-w-2xl overflow-hidden rounded-lg border shadow-xs">
								<PromotionFrame
									key={template.id}
									promotion={template.source}
									title={`Preview of ${template.name}`}
								/>
							</div>
						</div>
					</div>
				</div>
			)}
		</StudioShell>
	);
}
