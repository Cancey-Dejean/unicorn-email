<!--
	09 Admin · Option 2: One publisher at a time

	Built on the shadcn-svelte dashboard-01 shell. Publishers down the left, waiting ones first;
	the chosen publisher fills the rest with its one action, its promotions and its own history.
	The full audit log is one click away in a sheet.

	Mobbin references (researched through the Mobbin MCP):
	- Reddit — https://mobbin.com/screens/ef1ae11f-e221-43cf-84d4-a723ad7ae8c0
	  Taken: a queue on the left and the chosen item beside it, with Approve at the top of the item.
	- Stripe — https://mobbin.com/screens/5423e185-8374-4b6c-a4a0-2d3ae9adc1d0
	  Taken: a quiet list of one-line rows grouped under small headings, details on the right.
	- Reddit — https://mobbin.com/screens/eea4f845-25fa-4742-a7b8-a17679e18719
	  Taken: removal asks for a reason from a list plus a note, and says the reason is logged.
-->
<script lang="ts">
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import HistoryIcon from '@lucide/svelte/icons/history';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Sheet from '$lib/components/ui/sheet/index.js';
	import PublisherAvatar from '$designs/04-search-subscriptions/parts/publisher-avatar.svelte';
	import type { AdminPublisher } from '$designs/mock/admin';
	import { cn } from '$lib/utils.js';
	import { adminStatusInfo } from './parts/admin-badge.svelte';
	import AdminShell from './parts/admin-shell.svelte';
	import { AdminState } from './parts/admin-state.svelte';
	import AuditLines from './parts/audit-lines.svelte';
	import PublisherDetail from './parts/publisher-detail.svelte';
	import ReasonDialog from './parts/reason-dialog.svelte';
	import SubjectSheet from './parts/subject-sheet.svelte';

	const admin = new AdminState();
	let selected = $state<AdminPublisher>(admin.publishers[0]);
	// Phones show the list first, then the publisher that was tapped.
	let picked = $state(false);
	let logOpen = $state(false);

	const sections = $derived(
		[
			{ label: 'Waiting for approval', items: admin.waiting },
			{ label: 'Everyone else', items: admin.publishers.filter((p) => p.status !== 'pending') }
		].filter((section) => section.items.length > 0)
	);
</script>

<AdminShell title="Publishers">
	{#snippet actions()}
		<Button variant="outline" size="sm" onclick={() => (logOpen = true)}>
			<HistoryIcon />Audit log
		</Button>
	{/snippet}

	<!-- Below md the list and the publisher take turns; the phone shows one or the other. -->
	<div class="flex h-full">
		<nav
			aria-label="Publishers"
			class={cn(
				'w-full shrink-0 overflow-y-auto p-2 md:w-72 md:border-r',
				picked && 'max-md:hidden'
			)}
		>
			{#each sections as section (section.label)}
				<h2 class="px-2 pt-3 pb-1 text-xs font-medium text-muted-foreground">{section.label}</h2>
				<ul>
					{#each section.items as publisher (publisher.publisher.slug)}
						{@const info = adminStatusInfo[publisher.status]}
						<li>
							<button
								class="flex w-full items-center gap-2 rounded-md p-2 text-left text-sm outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current=true]:bg-accent"
								aria-current={selected === publisher}
								onclick={() => {
									selected = publisher;
									picked = true;
								}}
							>
								<PublisherAvatar publisher={publisher.publisher} class="size-6" />
								<span class="min-w-0 flex-1 truncate">{publisher.publisher.name}</span>
								{#if publisher.status === 'suspended'}
									<info.icon class="size-3.5 {info.class}" aria-label={info.label} />
								{/if}
							</button>
						</li>
					{/each}
				</ul>
			{/each}
		</nav>

		<div class={cn('min-w-0 flex-1 overflow-y-auto', !picked && 'max-md:hidden')}>
			<div class="mx-auto max-w-2xl p-4 md:p-8">
				<Button variant="ghost" size="sm" class="mb-4 md:hidden" onclick={() => (picked = false)}>
					<ArrowLeftIcon />Publishers
				</Button>
				<PublisherDetail state={admin} publisher={selected} />
			</div>
		</div>
	</div>
</AdminShell>

<Sheet.Root bind:open={logOpen}>
	<Sheet.Content class="w-full gap-0 sm:max-w-md">
		<Sheet.Header>
			<Sheet.Title>Audit log</Sheet.Title>
			<Sheet.Description
				>Everything admins have done, newest first. It can't be edited.</Sheet.Description
			>
		</Sheet.Header>
		<div class="overflow-y-auto p-4 pt-0"><AuditLines events={admin.events} /></div>
	</Sheet.Content>
</Sheet.Root>

<SubjectSheet state={admin} />
<ReasonDialog state={admin} />
