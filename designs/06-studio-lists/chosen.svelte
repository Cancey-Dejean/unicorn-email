<!--
	06 Studio lists · CHOSEN: option 3's dashboard, option 1's Promotions table, option 2's
	Templates gallery

	Mobbin references (researched through the Mobbin MCP):
	- Customer.io — https://mobbin.com/screens/9961305a-c801-43f8-8917-1f2ce43923a2
	  Taken (dashboard): each row carries its own next step in words and as a button.
	- HubSpot — https://mobbin.com/screens/7fe0cf1e-1fce-4f85-91d2-682df359ca83
	  Taken (promotions): status tabs with counts across the top of the table, search beside them.
	- Outseta — https://mobbin.com/screens/804d7517-45f2-4592-b486-b73f3c919817
	  Taken (promotions): a plain table with a status badge column and delivery numbers.
	- HoneyBook — https://mobbin.com/screens/6a7d2011-d1bc-4e81-aecb-42bf77c4d34a
	  Taken (templates): a thumbnail grid with the name and a "…" menu under each.
-->
<script lang="ts">
	import PlusIcon from '@lucide/svelte/icons/plus';
	import SearchIcon from '@lucide/svelte/icons/search';
	import EllipsisIcon from '@lucide/svelte/icons/ellipsis';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import * as Table from '$lib/components/ui/table/index.js';
	import * as Tabs from '$lib/components/ui/tabs/index.js';
	import {
		countByStatus,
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
	let filter = $state<PublicationStatus | 'all'>('all');
	let query = $state('');

	const inStatus = (...statuses: PublicationStatus[]) =>
		studioPromotions.filter((p) => statuses.includes(p.status));

	// Dashboard: grouped by how soon each promotion needs the designer.
	const sections = [
		{
			title: 'Needs you',
			hint: 'Stopped before reaching everyone.',
			rows: inStatus('failed', 'paused')
		},
		{
			title: 'Going out',
			hint: 'In progress or on the calendar.',
			rows: inStatus('publishing', 'scheduled')
		},
		{ title: 'Pick up where you left off', hint: 'Your drafts.', rows: inStatus('draft') }
	];

	// Promotions: one table, filtered by status tab and search.
	const filtered = $derived(
		studioPromotions.filter(
			(p) =>
				(filter === 'all' || p.status === filter) &&
				p.title.toLowerCase().includes(query.trim().toLowerCase())
		)
	);
</script>

{#snippet row(promotion: StudioPromotion)}
	<li class="flex items-center gap-3 p-3 text-sm">
		<TemplateThumb template={promotion.template} class="w-20 shrink-0 max-sm:hidden" />
		<div class="min-w-0 flex-1">
			<p class="flex flex-wrap items-center gap-2">
				<span class="truncate font-medium">{promotion.title}</span>
				<StatusBadge status={promotion.status} />
			</p>
			<p class="mt-0.5 truncate text-muted-foreground">
				{promotion.note ?? promotion.when}{#if promotion.delivered !== null}
					· {formatCount(promotion.delivered)} of {formatCount(promotion.audience)} delivered{/if}
			</p>
		</div>
		<Button
			variant={promotion.status === 'failed' || promotion.status === 'paused'
				? 'default'
				: 'outline'}
			size="sm"
		>
			{primaryAction[promotion.status]}
		</Button>
		<PromotionActions {promotion} />
	</li>
{/snippet}

<StudioShell title={surface}>
	{#snippet actions()}
		<StudioTabs bind:value={surface} />
		<Button size="sm"><PlusIcon /><span class="max-sm:sr-only">New promotion</span></Button>
	{/snippet}

	{#if surface === 'Dashboard'}
		<div class="mx-auto max-w-4xl p-4 lg:p-8">
			<p class="mb-6 rounded-lg bg-muted px-4 py-3 text-sm">
				<span class="font-medium">{studioPublisher.name}</span> has
				<span class="font-medium tabular-nums">{formatCount(studioPublisher.followers)}</span>
				followers. 6 promotions published this month.
			</p>
			{#each sections as section (section.title)}
				{#if section.rows.length}
					<section class="mt-6 first:mt-0">
						<h2 class="font-medium">
							{section.title} <span class="text-muted-foreground">{section.rows.length}</span>
						</h2>
						<p class="text-sm text-muted-foreground">{section.hint}</p>
						<ul class="mt-2 divide-y rounded-lg border">
							{#each section.rows as promotion (promotion.id)}{@render row(promotion)}{/each}
						</ul>
					</section>
				{/if}
			{/each}
			<p class="mt-6 text-sm">
				<Button variant="link" class="h-auto p-0" onclick={() => (surface = 'Promotions')}>
					See all {studioPromotions.length} promotions, including {countByStatus('published')} published
				</Button>
			</p>
		</div>
	{:else if surface === 'Promotions'}
		<div class="flex flex-wrap items-center gap-2 border-b px-4 py-3 lg:px-6">
			<Tabs.Root value={filter} onValueChange={(value) => (filter = value as typeof filter)}>
				<Tabs.List aria-label="Status" class="h-auto flex-wrap">
					<Tabs.Trigger value="all">
						All <Badge variant="secondary">{studioPromotions.length}</Badge>
					</Tabs.Trigger>
					{#each publicationStatuses as status (status)}
						<Tabs.Trigger value={status}>
							{statusInfo[status].label}
							<Badge variant="secondary">{countByStatus(status)}</Badge>
						</Tabs.Trigger>
					{/each}
				</Tabs.List>
			</Tabs.Root>
			<div class="relative ml-auto">
				<SearchIcon
					class="absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-muted-foreground"
				/>
				<Input
					class="h-8 w-52 pl-7"
					placeholder="Search promotions"
					aria-label="Search promotions"
					bind:value={query}
				/>
			</div>
		</div>
		<Table.Root>
			<Table.Header>
				<Table.Row>
					<Table.Head class="pl-4 lg:pl-6">Promotion</Table.Head>
					<Table.Head>Status</Table.Head>
					<Table.Head class="max-lg:hidden">When</Table.Head>
					<Table.Head class="text-right max-md:hidden">Audience</Table.Head>
					<Table.Head class="text-right max-md:hidden">Delivered</Table.Head>
					<Table.Head class="w-10 pr-4"><span class="sr-only">Actions</span></Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#each filtered as promotion (promotion.id)}
					<Table.Row>
						<Table.Cell class="max-w-0 pl-4 lg:pl-6">
							<span class="block truncate font-medium">{promotion.title}</span>
							{#if promotion.note}
								<span class="block truncate text-xs text-muted-foreground">{promotion.note}</span>
							{/if}
						</Table.Cell>
						<Table.Cell><StatusBadge status={promotion.status} /></Table.Cell>
						<Table.Cell class="text-muted-foreground max-lg:hidden">{promotion.when}</Table.Cell>
						<Table.Cell class="text-right tabular-nums max-md:hidden">
							{formatCount(promotion.audience)}
						</Table.Cell>
						<Table.Cell class="text-right tabular-nums max-md:hidden">
							{formatCount(promotion.delivered)}
						</Table.Cell>
						<Table.Cell class="pr-4"><PromotionActions {promotion} /></Table.Cell>
					</Table.Row>
				{:else}
					<Table.Row class="hover:bg-transparent">
						<Table.Cell colspan={6} class="h-24 text-center text-muted-foreground">
							No promotions match.
						</Table.Cell>
					</Table.Row>
				{/each}
			</Table.Body>
		</Table.Root>
	{:else}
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
	{/if}
</StudioShell>
