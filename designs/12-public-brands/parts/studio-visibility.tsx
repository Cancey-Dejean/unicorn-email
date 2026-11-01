'use client';

// The studio side of public brand pages: choosing who can see a promotion when publishing
// (design 08's panel) and seeing and changing it on the promotions list (06). Each option uses
// its own control; making a promotion public from the list always asks first.
import { GlobeIcon, MoreHorizontalIcon, UsersIcon } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle
} from '@/components/ui/dialog';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow
} from '@/components/ui/table';
import { cn } from '@/lib/utils';
import { StatusBadge } from '@/designs/06-studio-lists/parts/status-badge';
import { StudioShell } from '@/designs/06-studio-lists/parts/studio-shell';
import { formatCount, studioPromotions, studioPublisher } from '@/designs/mock/studio';
import type { BrandsState, Visibility } from './brands-state';

export type VisibilityControlKind = 'radio' | 'select' | 'switch';

export const visibilityInfo = {
	subscribers: {
		label: 'Subscribers only',
		hint: 'Only your followers get it, in their inbox.',
		icon: UsersIcon
	},
	public: {
		label: 'Public',
		hint: 'Followers get it, and anyone can read it on your brand page.',
		icon: GlobeIcon
	}
} satisfies Record<Visibility, { label: string; hint: string; icon: typeof GlobeIcon }>;

const options: Visibility[] = ['subscribers', 'public'];
const isVisibility = (value: unknown): value is Visibility => options.some((o) => o === value);

/** Who can see it: an icon and a word, never colour alone. */
export function VisibilityBadge({ visibility }: { visibility: Visibility }) {
	const info = visibilityInfo[visibility];
	return (
		<Badge variant="outline" className="gap-1">
			<info.icon />
			{info.label}
		</Badge>
	);
}

/** The choice in the publish panel, in the option's own control. */
function VisibilityControl({
	kind,
	value,
	onChange
}: {
	kind: VisibilityControlKind;
	value: Visibility;
	onChange: (next: Visibility) => void;
}) {
	if (kind === 'radio') {
		return (
			<fieldset className="grid gap-2">
				<legend className="mb-2 text-sm font-medium">Who can see it?</legend>
				{options.map((option) => {
					const info = visibilityInfo[option];
					return (
						<label
							key={option}
							className={cn(
								'grid cursor-pointer grid-cols-[auto_minmax(0,1fr)] gap-x-3 rounded-lg border p-3 text-sm has-focus-visible:ring-2 has-focus-visible:ring-ring',
								value === option && 'border-primary bg-accent/50'
							)}
						>
							<input
								type="radio"
								name="publish-visibility"
								className="sr-only"
								value={option}
								checked={value === option}
								onChange={() => onChange(option)}
							/>
							<info.icon className="row-span-2 mt-0.5 size-4 text-muted-foreground" />
							<span className="font-medium">{info.label}</span>
							<span className="text-muted-foreground">{info.hint}</span>
						</label>
					);
				})}
			</fieldset>
		);
	}
	if (kind === 'select') {
		const info = visibilityInfo[value];
		return (
			<div className="grid gap-2">
				<Label htmlFor="publish-visibility">Who can see it</Label>
				<Select value={value} onValueChange={(next) => isVisibility(next) && onChange(next)}>
					<SelectTrigger id="publish-visibility" className="h-auto w-full py-2">
						<span className="flex items-start gap-2 text-start">
							<info.icon className="mt-0.5 size-4 shrink-0" />
							<span>
								<span className="block font-medium">{info.label}</span>
								<span className="block text-xs text-muted-foreground">{info.hint}</span>
							</span>
						</span>
					</SelectTrigger>
					<SelectContent>
						{options.map((option) => (
							<SelectItem key={option} value={option}>
								{visibilityInfo[option].label}
							</SelectItem>
						))}
					</SelectContent>
				</Select>
			</div>
		);
	}
	return (
		<div className="flex items-start justify-between gap-4 rounded-lg border p-3">
			<div className="text-sm">
				<Label htmlFor="publish-visibility">Show on your public brand page</Label>
				<p className="mt-1 text-muted-foreground">
					{value === 'public'
						? 'Anyone can read it there, signed in or not. Followers get it too.'
						: 'Off: only your followers get it, in their inbox.'}
				</p>
			</div>
			<Switch
				id="publish-visibility"
				checked={value === 'public'}
				onCheckedChange={(checked) => onChange(checked ? 'public' : 'subscribers')}
			/>
		</div>
	);
}

/** The control on each promotion row. Turning it public goes through `askPublic`. */
function RowControl({
	kind,
	title,
	value,
	onChange,
	askPublic
}: {
	kind: VisibilityControlKind;
	title: string;
	value: Visibility;
	onChange: (next: Visibility) => void;
	askPublic: () => void;
}) {
	const change = (next: Visibility) => (next === 'public' ? askPublic() : onChange(next));
	if (kind === 'switch') {
		return (
			<span className="flex items-center gap-2">
				<Switch
					checked={value === 'public'}
					onCheckedChange={(checked) => change(checked ? 'public' : 'subscribers')}
					aria-label={`Show “${title}” on your public brand page`}
				/>
				<span className="text-sm text-muted-foreground">{visibilityInfo[value].label}</span>
			</span>
		);
	}
	if (kind === 'select') {
		return (
			<Select value={value} onValueChange={(next) => isVisibility(next) && change(next)}>
				<SelectTrigger size="sm" aria-label={`Who can see “${title}”`}>
					{visibilityInfo[value].label}
				</SelectTrigger>
				<SelectContent>
					{options.map((option) => (
						<SelectItem key={option} value={option}>
							{visibilityInfo[option].label}
						</SelectItem>
					))}
				</SelectContent>
			</Select>
		);
	}
	return (
		<span className="flex items-center gap-1">
			<VisibilityBadge visibility={value} />
			<DropdownMenu>
				<DropdownMenuTrigger
					render={<Button variant="ghost" size="icon-sm" aria-label={`More for “${title}”`} />}
				>
					<MoreHorizontalIcon />
				</DropdownMenuTrigger>
				<DropdownMenuContent align="end">
					{value === 'public' ? (
						<DropdownMenuItem onClick={() => change('subscribers')}>
							<UsersIcon />
							Make subscribers only
						</DropdownMenuItem>
					) : (
						<DropdownMenuItem onClick={() => change('public')}>
							<GlobeIcon />
							Make public…
						</DropdownMenuItem>
					)}
				</DropdownMenuContent>
			</DropdownMenu>
		</span>
	);
}

// Sent and scheduled promotions can change visibility; drafts choose it when they're published.
const listed = studioPromotions.filter((p) => p.status !== 'draft');
// The walnut side table draft, about to be published.
const draft = studioPromotions.find((p) => p.id === 'p3')!;

export function StudioVisibility({
	state,
	kind
}: {
	state: BrandsState;
	kind: VisibilityControlKind;
}) {
	const [confirming, setConfirming] = useState<{ id: string; title: string } | null>(null);
	const panelValue = state.visibilityOf(draft.id);

	return (
		<StudioShell title="Promotions">
			<div className="grid gap-6 p-4 lg:grid-cols-[minmax(0,1fr)_22rem] lg:p-6">
				<section aria-labelledby="studio-list-heading" className="min-w-0">
					<h2 id="studio-list-heading" className="mb-3 text-sm font-medium">
						Sent and scheduled
					</h2>
					<div className="overflow-x-auto rounded-lg border">
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Promotion</TableHead>
									<TableHead>Status</TableHead>
									<TableHead className="text-end">Delivered</TableHead>
									<TableHead>Who can see it</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{listed.map((promotion) => (
									<TableRow key={promotion.id}>
										<TableCell className="font-medium">{promotion.title}</TableCell>
										<TableCell>
											<StatusBadge status={promotion.status} />
										</TableCell>
										<TableCell className="text-end tabular-nums">
											{formatCount(promotion.delivered)}
										</TableCell>
										<TableCell>
											<RowControl
												kind={kind}
												title={promotion.title}
												value={state.visibilityOf(promotion.id)}
												onChange={(next) => state.setVisibilityOf(promotion.id, next)}
												askPublic={() =>
													setConfirming({ id: promotion.id, title: promotion.title })
												}
											/>
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					</div>
				</section>

				<Card className="self-start">
					<CardHeader>
						<CardTitle>Publish “{draft.title}”</CardTitle>
						<CardDescription>Check it over, then publish.</CardDescription>
					</CardHeader>
					<CardContent className="grid gap-4 text-sm">
						<div className="grid gap-1">
							<span className="text-muted-foreground">Subject</span>
							<span className="font-medium">New: the walnut side table</span>
						</div>
						<div className="grid gap-1">
							<span className="text-muted-foreground">When</span>
							<span className="font-medium">Now</span>
						</div>
						<VisibilityControl
							kind={kind}
							value={panelValue}
							onChange={(next) => state.setVisibilityOf(draft.id, next)}
						/>
						<p className="rounded-md bg-muted p-3">
							Send to {formatCount(18400)} followers of {studioPublisher.name} now
							{panelValue === 'public' ? ', and show it on your public brand page' : ''}?
						</p>
						<Button>Publish</Button>
					</CardContent>
				</Card>
			</div>

			<Dialog open={confirming !== null} onOpenChange={(open) => !open && setConfirming(null)}>
				<DialogContent className="sm:max-w-md">
					<DialogHeader>
						<DialogTitle>Make “{confirming?.title}” public?</DialogTitle>
						<DialogDescription>
							Anyone can read it on your brand page, signed in or not, and share its link. You can
							make it subscribers only again at any time.
						</DialogDescription>
					</DialogHeader>
					<DialogFooter>
						<Button variant="outline" onClick={() => setConfirming(null)}>
							Cancel
						</Button>
						<Button
							onClick={() => {
								if (confirming) state.setVisibilityOf(confirming.id, 'public');
								setConfirming(null);
							}}
						>
							<GlobeIcon />
							Make public
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</StudioShell>
	);
}
