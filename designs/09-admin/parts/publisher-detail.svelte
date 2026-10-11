<!-- Everything about one publisher: status, the one action, what they have published, history. -->
<script lang="ts">
	import PublisherAvatar from '$designs/04-search-subscriptions/parts/publisher-avatar.svelte';
	import type { AdminPublisher } from '$designs/mock/admin';
	import { formatCount } from '$designs/mock/studio';
	import AdminBadge from './admin-badge.svelte';
	import type { AdminState } from './admin-state.svelte';
	import AuditLines from './audit-lines.svelte';
	import SubjectAction from './subject-action.svelte';

	let { state: admin, publisher: item }: { state: AdminState; publisher: AdminPublisher } =
		$props();
	const promotions = $derived(admin.promotionsOf(item));
</script>

<div class="grid gap-8">
	<header class="flex flex-wrap items-center gap-3">
		<PublisherAvatar publisher={item.publisher} class="size-12" />
		<div class="min-w-0 flex-1">
			<h2 class="truncate text-lg font-semibold">{item.publisher.name}</h2>
			<p class="text-sm text-muted-foreground">
				{item.publisher.category} · {formatCount(item.publisher.followers)} followers
			</p>
		</div>
		<SubjectAction state={admin} subject={{ kind: 'publisher', publisher: item }} size="default" />
	</header>

	<div class="grid gap-2 text-sm">
		<p class="flex flex-wrap items-center gap-2">
			<AdminBadge status={item.status} />
			<span class="text-muted-foreground">
				Since {item.since}{item.reason ? ` · ${item.reason}` : ''}
			</span>
		</p>
		<p>{item.publisher.description}</p>
	</div>

	<section class="grid gap-3">
		<h3 class="text-sm font-medium">Promotions</h3>
		{#if promotions.length === 0}
			<p class="text-sm text-muted-foreground">Nothing published yet.</p>
		{:else}
			<ul class="divide-y rounded-lg border text-sm">
				{#each promotions as promotion (promotion.id)}
					<li class="flex items-center gap-3 p-3">
						<button
							class="min-w-0 flex-1 rounded-sm text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
							onclick={() => (admin.viewing = { kind: 'promotion', promotion })}
						>
							<span class="block truncate font-medium underline-offset-4 hover:underline">
								{promotion.promotion.title}
							</span>
							<span class="block text-xs text-muted-foreground">
								{promotion.published}{promotion.reports
									? ` · ${promotion.reports} reports`
									: ''}{promotion.status === 'removed' ? ' · Taken down' : ''}
							</span>
						</button>
						<SubjectAction state={admin} subject={{ kind: 'promotion', promotion }} />
					</li>
				{/each}
			</ul>
		{/if}
	</section>

	<section class="grid gap-3">
		<h3 class="text-sm font-medium">History</h3>
		<AuditLines events={admin.eventsOf(item)} />
	</section>
</div>
