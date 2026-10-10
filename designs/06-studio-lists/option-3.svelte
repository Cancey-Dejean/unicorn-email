<!--
	06 Studio lists · Option 3: What needs you, then everything else

	Mobbin references (researched through the Mobbin MCP):
	- Customer.io — https://mobbin.com/screens/9961305a-c801-43f8-8917-1f2ce43923a2
	  Taken: each row carries its own next step in words ("Campaign not started. Edit") instead of
	  only a status.
	- Eventbrite — https://mobbin.com/screens/34fb18b7-439b-4329-bab0-a7044bc68fa1
	  Taken: a short usage strip above the list, then rows with a thumbnail and status.
	- Kit — https://mobbin.com/screens/5a10bd07-3ec4-453c-b116-ca44f915d63e
	  Taken: templates shown with a large preview and two clear buttons beneath it.
-->
<script lang="ts">
	import PlusIcon from '@lucide/svelte/icons/plus';
	import CopyIcon from '@lucide/svelte/icons/copy';
	import PromotionFrame from '$lib/components/promotion-frame.svelte';
	import { Button } from '$lib/components/ui/button/index.js';
	import { cn } from '$lib/utils.js';
	import {
		formatCount,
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
	let templateId = $state(templates[0].id);
	const template = $derived(templates.find((t) => t.id === templateId) ?? templates[0]);

	const inStatus = (...statuses: PublicationStatus[]) =>
		studioPromotions.filter((p) => statuses.includes(p.status));

	const dashboardSections = [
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
	// Promotions lists every status, most urgent first.
	const order: PublicationStatus[] = [
		'failed',
		'paused',
		'publishing',
		'scheduled',
		'draft',
		'published'
	];
	const promotionSections = order.map((status) => ({
		title: statusInfo[status].label,
		hint: '',
		rows: inStatus(status)
	}));
</script>

{#snippet row(promotion: StudioPromotion)}
	<li class="flex items-center gap-3 p-3 text-sm">
		<TemplateThumb template={promotion.template} class="w-20 shrink-0 max-sm:hidden" />
		<div class="min-w-0 flex-1">
			<p class="flex flex-wrap items-center gap-2">
				<span class="truncate font-medium">{promotion.title}</span>
				<StatusBadge status={promotion.status} />
			</p>
			<!-- The row says what happened and what to do, in words. -->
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

{#snippet sections(list: typeof dashboardSections)}
	{#each list as section (section.title)}
		{#if section.rows.length}
			<section class="mt-6 first:mt-0">
				<h2 class="font-medium">
					{section.title} <span class="text-muted-foreground">{section.rows.length}</span>
				</h2>
				{#if section.hint}<p class="text-sm text-muted-foreground">{section.hint}</p>{/if}
				<ul class="mt-2 divide-y rounded-lg border">
					{#each section.rows as promotion (promotion.id)}{@render row(promotion)}{/each}
				</ul>
			</section>
		{/if}
	{/each}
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
			{@render sections(dashboardSections)}
		</div>
	{:else if surface === 'Promotions'}
		<div class="mx-auto max-w-4xl p-4 lg:p-8">{@render sections(promotionSections)}</div>
	{:else}
		<div class="flex h-full">
			<ul class="w-full shrink-0 space-y-1 overflow-y-auto border-r p-2 md:w-80">
				{#each templates as item (item.id)}
					<li>
						<button
							type="button"
							class={cn(
								'flex w-full items-center gap-3 rounded-lg p-2 text-left text-sm hover:bg-accent/60',
								item.id === template.id && 'bg-accent'
							)}
							aria-current={item.id === template.id ? 'true' : undefined}
							onclick={() => (templateId = item.id)}
						>
							<TemplateThumb template={item} class="w-16 shrink-0" />
							<span class="min-w-0">
								<span class="block truncate font-medium">{item.name}</span>
								<span class="block text-xs text-muted-foreground">Updated {item.updated}</span>
							</span>
						</button>
					</li>
				{/each}
			</ul>
			<div class="hidden min-w-0 flex-1 flex-col md:flex">
				<div class="flex items-center gap-2 border-b px-4 py-2">
					<div class="min-w-0 flex-1">
						<h2 class="truncate font-medium">{template.name}</h2>
						<p class="text-xs text-muted-foreground">
							Written in {template.source.authoredWith === 'tailwind' ? 'Tailwind' : 'CSS'} · used in
							{template.usedIn} promotions
						</p>
					</div>
					<Button variant="outline" size="sm"><CopyIcon /> Duplicate</Button>
					<Button size="sm">Use in a promotion</Button>
				</div>
				<div class="min-h-0 flex-1 bg-muted p-4">
					<div class="mx-auto h-full max-w-2xl overflow-hidden rounded-lg border shadow-xs">
						{#key template.id}
							<PromotionFrame promotion={template.source} title="Preview of {template.name}" />
						{/key}
					</div>
				</div>
			</div>
		</div>
	{/if}
</StudioShell>
