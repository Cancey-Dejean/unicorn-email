<!--
	09 Admin · Option 3: The log is the page

	Built on the shadcn-svelte dashboard-01 shell. One centred column: who is waiting, then the
	audit log by day. Everything else is found by name in a palette and acted on in a sheet.

	Mobbin references (researched through the Mobbin MCP):
	- Toggl Track — https://mobbin.com/screens/2deef352-1f6b-4757-a4c9-dcce106b0e6a
	  Taken: the audit log grouped under day headings, each line an author, an event and a time.
	- 7shifts — https://mobbin.com/screens/8b845427-b403-4eb7-87c9-aa771a00d378
	  Taken: each event as one sentence with the person first, in a single roomy column.
	- Vapi — https://mobbin.com/screens/593d7acd-2e16-4365-bcd6-02ce52f48f3b
	  Taken: a command palette with grouped results as the way to reach anything.
	- Fresha — https://mobbin.com/screens/849061eb-251c-49f8-99bc-7f4e6dda03d6
	  Taken: the confirmation lists what will stop working, then requires a "why" before the button.
-->
<script lang="ts">
	import SearchIcon from '@lucide/svelte/icons/search';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Command from '$lib/components/ui/command/index.js';
	import PublisherAvatar from '$designs/04-search-subscriptions/parts/publisher-avatar.svelte';
	import type { AuditEvent } from '$designs/mock/admin';
	import { adminStatusInfo } from './parts/admin-badge.svelte';
	import AdminShell from './parts/admin-shell.svelte';
	import { AdminState, sentence, type Subject } from './parts/admin-state.svelte';
	import ReasonDialog from './parts/reason-dialog.svelte';
	import SubjectAction from './parts/subject-action.svelte';
	import SubjectSheet from './parts/subject-sheet.svelte';

	const admin = new AdminState();
	let paletteOpen = $state(false);

	const days = $derived(
		admin.events.reduce<{ label: string; events: AuditEvent[] }[]>((groups, event) => {
			const last = groups.at(-1);
			if (last?.label === event.day) last.events.push(event);
			else groups.push({ label: event.day, events: [event] });
			return groups;
		}, [])
	);

	function open(subject: Subject) {
		paletteOpen = false;
		admin.viewing = subject;
	}
</script>

<svelte:window
	onkeydown={(event) => {
		if (event.key === 'k' && (event.metaKey || event.ctrlKey)) {
			event.preventDefault();
			paletteOpen = !paletteOpen;
		}
	}}
/>

<AdminShell title="Admin">
	{#snippet actions()}
		<Button
			variant="outline"
			size="sm"
			class="text-muted-foreground"
			onclick={() => (paletteOpen = true)}
		>
			<SearchIcon />
			<span class="max-sm:sr-only">Find a publisher or promotion</span>
			<kbd class="rounded border bg-muted px-1 font-sans text-[10px] max-sm:hidden">⌘K</kbd>
		</Button>
	{/snippet}

	<div class="mx-auto grid max-w-2xl gap-10 p-4 md:p-8">
		{#if admin.waiting.length > 0}
			<section class="grid gap-3">
				<h2 class="text-sm font-medium">Waiting for approval</h2>
				<ul class="divide-y rounded-lg border text-sm">
					{#each admin.waiting as publisher (publisher.publisher.slug)}
						<li class="flex items-center gap-3 p-3">
							<PublisherAvatar publisher={publisher.publisher} />
							<button
								class="min-w-0 flex-1 rounded-sm text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
								onclick={() => open({ kind: 'publisher', publisher })}
							>
								<span class="block truncate font-medium underline-offset-4 hover:underline">
									{publisher.publisher.name}
								</span>
								<span class="block text-xs text-muted-foreground">Applied {publisher.since}</span>
							</button>
							<SubjectAction state={admin} subject={{ kind: 'publisher', publisher }} />
						</li>
					{/each}
				</ul>
			</section>
		{/if}

		<section class="grid gap-6">
			<h2 class="text-sm font-medium">Audit log</h2>
			{#each days as day (day.label)}
				<div class="grid gap-3">
					<h3 class="text-xs text-muted-foreground">{day.label}</h3>
					<ul class="grid gap-4 text-sm">
						{#each day.events as event (event.id)}
							<li class="flex gap-3">
								<div class="min-w-0 flex-1">
									<p><span class="font-medium">{event.actor}</span> {sentence(event)}</p>
									{#if event.reason}
										<p class="text-muted-foreground">
											{event.reason}{event.note ? ` · ${event.note}` : ''}
										</p>
									{/if}
								</div>
								<time class="shrink-0 text-xs text-muted-foreground tabular-nums">{event.time}</time
								>
							</li>
						{/each}
					</ul>
				</div>
			{/each}
		</section>
	</div>
</AdminShell>

<Command.Dialog
	bind:open={paletteOpen}
	title="Find a publisher or promotion"
	description="Open one to approve, suspend, take down or restore it."
	filter={(value, search) => (value.toLowerCase().includes(search.toLowerCase()) ? 1 : 0)}
>
	<Command.Input placeholder="Find a publisher or promotion…" />
	<Command.List>
		<Command.Empty>Nothing matches.</Command.Empty>
		<Command.Group heading="Publishers">
			{#each admin.publishers as publisher (publisher.publisher.slug)}
				<Command.Item
					value={publisher.publisher.name}
					onSelect={() => open({ kind: 'publisher', publisher })}
				>
					<PublisherAvatar publisher={publisher.publisher} class="size-5" />
					<span class="min-w-0 flex-1 truncate">{publisher.publisher.name}</span>
					<span class="text-xs text-muted-foreground">
						{adminStatusInfo[publisher.status].label}
					</span>
				</Command.Item>
			{/each}
		</Command.Group>
		<Command.Separator />
		<Command.Group heading="Promotions">
			{#each admin.promotions as promotion (promotion.id)}
				<Command.Item
					value="{promotion.promotion.title} · {promotion.promotion.publisher.name}"
					onSelect={() => open({ kind: 'promotion', promotion })}
				>
					<span class="min-w-0 flex-1 truncate">{promotion.promotion.title}</span>
					<span class="text-xs text-muted-foreground">
						{adminStatusInfo[promotion.status].label}
					</span>
				</Command.Item>
			{/each}
		</Command.Group>
	</Command.List>
</Command.Dialog>

<SubjectSheet state={admin} />
<ReasonDialog state={admin} />
