<!--
	06 Studio lists · Option 2: Pipeline board and template gallery

	Mobbin references (researched through the Mobbin MCP):
	- Strut — https://mobbin.com/screens/7696b0fd-e7eb-490d-9027-85ea7b6d522f
	  Taken: one column per stage with a count in its header and plain cards underneath.
	- Buffer — https://mobbin.com/screens/ce57e680-83b0-4808-9a98-10bf5fc89490
	  Taken: cards led by a preview of the content, with the title and a tag below.
	- HoneyBook — https://mobbin.com/screens/6a7d2011-d1bc-4e81-aecb-42bf77c4d34a
	  Taken: templates as a thumbnail grid with the name and a "…" menu under each.
-->
<script lang="ts">
	import PlusIcon from '@lucide/svelte/icons/plus';
	import EllipsisIcon from '@lucide/svelte/icons/ellipsis';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu/index.js';
	import {
		formatCount,
		publicationStatuses,
		studioPromotions,
		studioPublisher,
		templates,
		type PublicationStatus,
		type StudioPromotion
	} from '$designs/mock/studio';
	import PromotionActions, { primaryAction } from './parts/promotion-actions.svelte';
	import StatusBadge, { statusInfo } from './parts/status-badge.svelte';
	import StudioShell from './parts/studio-shell.svelte';
	import StudioTabs, { type StudioSurface } from './parts/studio-tabs.svelte';
	import TemplateThumb from './parts/template-thumb.svelte';

	let surface = $state<StudioSurface>('Dashboard');

	const inStatus = (status: PublicationStatus) =>
		studioPromotions.filter((p) => p.status === status);
	const attention = studioPromotions.filter((p) => p.status === 'failed' || p.status === 'paused');
	// The dashboard shows only the stages still moving; Promotions shows every status.
	const columns = $derived(
		surface === 'Dashboard'
			? (['draft', 'scheduled', 'publishing'] as PublicationStatus[])
			: [...publicationStatuses]
	);
</script>

{#snippet card(promotion: StudioPromotion)}
	<article class="rounded-lg border bg-background p-3 shadow-xs">
		<TemplateThumb template={promotion.template} class="aspect-2/1" />
		<div class="mt-2 flex items-start gap-1">
			<h3 class="min-w-0 flex-1 text-sm leading-snug font-medium">{promotion.title}</h3>
			<PromotionActions {promotion} />
		</div>
		<p class="mt-1 text-xs text-muted-foreground">{promotion.note ?? promotion.when}</p>
		{#if promotion.delivered !== null && promotion.audience}
			<div
				class="mt-2 h-1 overflow-hidden rounded-full bg-muted"
				role="progressbar"
				aria-label="Delivered"
				aria-valuenow={Math.round((promotion.delivered / promotion.audience) * 100)}
				aria-valuemin={0}
				aria-valuemax={100}
			>
				<div
					class="h-full bg-primary"
					style="width: {(promotion.delivered / promotion.audience) * 100}%"
				></div>
			</div>
			<p class="mt-1 text-xs text-muted-foreground tabular-nums">
				{formatCount(promotion.delivered)} of {formatCount(promotion.audience)} delivered
			</p>
		{/if}
	</article>
{/snippet}

<StudioShell title={surface}>
	{#snippet actions()}
		<StudioTabs bind:value={surface} />
		<Button size="sm"><PlusIcon /><span class="max-sm:sr-only">New promotion</span></Button>
	{/snippet}

	{#if surface === 'Templates'}
		<ul class="grid gap-4 p-4 sm:grid-cols-2 lg:p-6 xl:grid-cols-3">
			{#each templates as template (template.id)}
				<li>
					<TemplateThumb {template} />
					<div class="mt-2 flex items-center gap-2">
						<div class="min-w-0 flex-1">
							<p class="truncate text-sm font-medium">{template.name}</p>
							<p class="text-xs text-muted-foreground">
								Updated {template.updated} · used in {template.usedIn}
							</p>
						</div>
						<DropdownMenu.Root>
							<DropdownMenu.Trigger>
								{#snippet child({ props })}
									<Button
										{...props}
										variant="ghost"
										size="icon-sm"
										aria-label="Actions for {template.name}"
									>
										<EllipsisIcon />
									</Button>
								{/snippet}
							</DropdownMenu.Trigger>
							<DropdownMenu.Content align="end" class="w-44">
								<DropdownMenu.Item>Edit</DropdownMenu.Item>
								<DropdownMenu.Item>Duplicate</DropdownMenu.Item>
								<DropdownMenu.Item>Use in a promotion</DropdownMenu.Item>
							</DropdownMenu.Content>
						</DropdownMenu.Root>
					</div>
				</li>
			{/each}
		</ul>
	{:else}
		<div class="flex h-full flex-col">
			{#if surface === 'Dashboard'}
				<div class="grid gap-3 border-b p-4 md:grid-cols-3 lg:px-6">
					<div>
						<p class="text-sm text-muted-foreground">{studioPublisher.name}</p>
						<p class="text-2xl font-semibold tabular-nums">
							{formatCount(studioPublisher.followers)}
							<span class="text-sm font-normal text-muted-foreground">followers</span>
						</p>
					</div>
					{#each attention as promotion (promotion.id)}
						<div class="flex items-center gap-3 rounded-lg border p-3 text-sm">
							<div class="min-w-0 flex-1">
								<StatusBadge status={promotion.status} />
								<p class="mt-1 truncate font-medium">{promotion.title}</p>
								<p class="truncate text-xs text-muted-foreground">{promotion.note}</p>
							</div>
							<Button variant="outline" size="sm">{primaryAction[promotion.status]}</Button>
						</div>
					{/each}
				</div>
			{/if}
			<!-- One column per status; the board scrolls sideways when they do not all fit. -->
			<div class="flex min-h-0 flex-1 gap-3 overflow-x-auto p-4 lg:px-6">
				{#each columns as status (status)}
					<section class="flex w-72 shrink-0 flex-col rounded-xl bg-muted/60 p-2">
						<h2 class="flex items-center gap-2 px-1 pb-2 text-sm font-medium">
							<StatusBadge {status} class="bg-background" />
							<span class="text-muted-foreground">{inStatus(status).length}</span>
							<span class="sr-only">{statusInfo[status].label} promotions</span>
						</h2>
						<div class="flex flex-col gap-2">
							{#each inStatus(status) as promotion (promotion.id)}
								{@render card(promotion)}
							{:else}
								<p class="p-4 text-center text-xs text-muted-foreground">Nothing here</p>
							{/each}
						</div>
					</section>
				{/each}
			</div>
		</div>
	{/if}
</StudioShell>
