<!--
	06 Studio lists · Option 1: Stat cards and tables

	Built on the shadcn-svelte dashboard-01 block: its stat cards and table layout.

	Mobbin references (researched through the Mobbin MCP):
	- HubSpot — https://mobbin.com/screens/7fe0cf1e-1fce-4f85-91d2-682df359ca83
	  Taken: status tabs across the top of the table (All, Drafts, Scheduled, Sent), search under
	  them, and row actions that appear beside the name.
	- Outseta — https://mobbin.com/screens/804d7517-45f2-4592-b486-b73f3c919817
	  Taken: a plain table with a status badge column, send time and delivery numbers.
-->
<script lang="ts">
	import PlusIcon from '@lucide/svelte/icons/plus';
	import SearchIcon from '@lucide/svelte/icons/search';
	import CopyIcon from '@lucide/svelte/icons/copy';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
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
	import PromotionActions from './parts/promotion-actions.svelte';
	import StatusBadge, { statusInfo } from './parts/status-badge.svelte';
	import StudioShell from './parts/studio-shell.svelte';
	import StudioTabs, { type StudioSurface } from './parts/studio-tabs.svelte';
	import TemplateThumb from './parts/template-thumb.svelte';

	let surface = $state<StudioSurface>('Dashboard');
	let filter = $state<PublicationStatus | 'all'>('all');

	const stats = [
		{ label: 'Followers', value: formatCount(studioPublisher.followers), note: '+212 this month' },
		{ label: 'Published this month', value: '6', note: '18,120 delivered on average' },
		{ label: 'Scheduled', value: String(countByStatus('scheduled')), note: 'Next goes out Oct 14' },
		{ label: 'Drafts', value: String(countByStatus('draft')), note: '1 has checks to fix' }
	];
	const filtered = $derived(
		studioPromotions.filter((p) => filter === 'all' || p.status === filter)
	);
</script>

{#snippet promotionsTable(rows: StudioPromotion[])}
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
			{#each rows as promotion (promotion.id)}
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
			{/each}
		</Table.Body>
	</Table.Root>
{/snippet}

<StudioShell title={surface}>
	{#snippet actions()}
		<StudioTabs bind:value={surface} />
		<Button size="sm"><PlusIcon /><span class="max-sm:sr-only">New promotion</span></Button>
	{/snippet}

	{#if surface === 'Dashboard'}
		<div class="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
			<div class="grid grid-cols-1 gap-4 px-4 lg:px-6 @xl/main:grid-cols-2 @5xl/main:grid-cols-4">
				{#each stats as stat (stat.label)}
					<Card.Root class="@container/card">
						<Card.Header>
							<Card.Description>{stat.label}</Card.Description>
							<Card.Title class="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
								{stat.value}
							</Card.Title>
						</Card.Header>
						<Card.Footer class="text-sm text-muted-foreground">{stat.note}</Card.Footer>
					</Card.Root>
				{/each}
			</div>
			<section>
				<div class="flex items-center justify-between px-4 pb-2 lg:px-6">
					<h2 class="font-medium">Recent promotions</h2>
					<Button variant="link" size="sm" onclick={() => (surface = 'Promotions')}>View all</Button
					>
				</div>
				<div class="border-y">{@render promotionsTable(studioPromotions.slice(3, 8))}</div>
			</section>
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
				/>
			</div>
		</div>
		{@render promotionsTable(filtered)}
	{:else}
		<Table.Root>
			<Table.Header>
				<Table.Row>
					<Table.Head class="pl-4 lg:pl-6">Template</Table.Head>
					<Table.Head class="max-md:hidden">Written in</Table.Head>
					<Table.Head class="text-right max-md:hidden">Used in</Table.Head>
					<Table.Head>Updated</Table.Head>
					<Table.Head class="pr-4 text-right"><span class="sr-only">Actions</span></Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#each templates as template (template.id)}
					<Table.Row>
						<Table.Cell class="pl-4 lg:pl-6">
							<span class="flex items-center gap-3">
								<TemplateThumb {template} class="w-20 shrink-0" />
								<span class="font-medium">{template.name}</span>
							</span>
						</Table.Cell>
						<Table.Cell class="text-muted-foreground max-md:hidden">
							{template.source.authoredWith === 'tailwind' ? 'Tailwind' : 'CSS'}
						</Table.Cell>
						<Table.Cell class="text-right tabular-nums max-md:hidden">
							{template.usedIn} promotions
						</Table.Cell>
						<Table.Cell class="text-muted-foreground">{template.updated}</Table.Cell>
						<Table.Cell class="pr-4 text-right">
							<Button variant="outline" size="sm">
								<CopyIcon /><span class="max-sm:sr-only">Duplicate</span>
							</Button>
						</Table.Cell>
					</Table.Row>
				{/each}
			</Table.Body>
		</Table.Root>
	{/if}
</StudioShell>
