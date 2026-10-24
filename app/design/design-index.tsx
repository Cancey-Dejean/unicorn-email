'use client';

import { ExternalLinkIcon } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import {
	Card,
	CardAction,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle
} from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { isBuilt } from '@/designs/built';
import {
	groups,
	issueUrl,
	personaLabels,
	personas,
	statusLabels,
	statuses,
	type DesignStatus,
	type Persona
} from '@/designs/registry';

const statusVariants: Record<DesignStatus, React.ComponentProps<typeof Badge>['variant']> = {
	planned: 'outline',
	draft: 'secondary',
	reviewed: 'default',
	approved: 'default'
};

const count = (persona: Persona) => groups.filter((g) => g.persona === persona).length;

export function DesignIndex() {
	const router = useRouter();
	const pathname = usePathname();
	// The selected persona lives in the URL so a filtered view can be linked and survives reload.
	const param = useSearchParams().get('persona');
	const persona = personas.find((p) => p === param) ?? 'all';
	const visible = groups.filter((g) => persona === 'all' || g.persona === persona);
	const statusCount = (status: DesignStatus) => visible.filter((g) => g.status === status).length;

	function selectPersona(value: string) {
		router.replace(value === 'all' ? pathname : `${pathname}?persona=${value}`, { scroll: false });
	}

	return (
		<>
			<div className="mt-8 flex flex-wrap items-center justify-between gap-3">
				<Tabs
					value={persona}
					onValueChange={(value) => selectPersona(String(value))}
					className="max-w-full"
				>
					{/* Scrolls sideways on narrow screens rather than clipping the last persona. */}
					<TabsList aria-label="Persona" className="max-w-full justify-start overflow-x-auto">
						<TabsTrigger value="all">
							All <span className="text-muted-foreground">{groups.length}</span>
						</TabsTrigger>
						{personas.map((p) => (
							<TabsTrigger key={p} value={p}>
								{personaLabels[p]} <span className="text-muted-foreground">{count(p)}</span>
							</TabsTrigger>
						))}
					</TabsList>
				</Tabs>
				<ul
					className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground"
					aria-label="Status summary"
				>
					{statuses.map((status) => (
						<li key={status}>
							<span className="font-medium text-foreground">{statusCount(status)}</span>{' '}
							{statusLabels[status].toLowerCase()}
						</li>
					))}
				</ul>
			</div>

			<ul className="mt-6 space-y-4">
				{visible.map((group) => (
					<li key={group.slug}>
						<Card>
							<CardHeader>
								<CardTitle className="flex flex-wrap items-center gap-2">
									<span className="text-muted-foreground tabular-nums">
										{group.slug.slice(0, 2)}
									</span>
									{group.title}
									<Badge variant={statusVariants[group.status]}>{statusLabels[group.status]}</Badge>
								</CardTitle>
								<CardDescription>{group.scope}</CardDescription>
								<CardAction className="flex items-center gap-2">
									<Badge variant="outline">{personaLabels[group.persona]}</Badge>
									<a
										className="inline-flex items-center gap-1 text-sm text-primary underline-offset-4 hover:underline"
										href={issueUrl(group.issue)}
										target="_blank"
										rel="noreferrer"
									>
										Issue {group.issue}
										<ExternalLinkIcon className="size-3" />
									</a>
								</CardAction>
							</CardHeader>
							<CardContent>
								{group.options.length === 0 ? (
									<p className="text-sm text-muted-foreground">No designs yet.</p>
								) : (
									<ul className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
										{group.options.map((option) => (
											<li key={option.slug}>
												<p className="flex items-center gap-2 font-medium">
													{isBuilt(group.slug, option.slug) ? (
														<Link
															className="underline underline-offset-4"
															href={`/design/${group.slug}/${option.slug}`}
														>
															{option.title}
														</Link>
													) : (
														<span>{option.title}</span>
													)}
													{option.chosen ? <Badge>Chosen</Badge> : null}
													{isBuilt(group.slug, option.slug) ? null : (
														<Badge variant="outline">Being rebuilt</Badge>
													)}
												</p>
												<p className="text-sm text-muted-foreground">{option.summary}</p>
												<p className="mt-1 text-xs text-muted-foreground">
													Mobbin:{' '}
													{option.mobbin.map((ref, index) => (
														<span key={ref.url}>
															{index > 0 ? ', ' : null}
															<a
																className="text-primary underline-offset-4 hover:underline"
																href={ref.url}
																target="_blank"
																rel="noreferrer"
																title={ref.taken}
															>
																{ref.app}
															</a>
														</span>
													))}
												</p>
											</li>
										))}
									</ul>
								)}
							</CardContent>
						</Card>
					</li>
				))}
			</ul>
		</>
	);
}
