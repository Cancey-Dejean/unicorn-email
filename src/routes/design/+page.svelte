<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import ExternalLinkIcon from '@lucide/svelte/icons/external-link';
	import { Badge, type BadgeVariant } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import * as Tabs from '$lib/components/ui/tabs/index.js';
	import {
		groups,
		issueUrl,
		personaLabels,
		personas,
		statusLabels,
		statuses,
		type DesignStatus,
		type Persona
	} from '$designs/registry';

	const statusVariants: Record<DesignStatus, BadgeVariant> = {
		planned: 'outline',
		draft: 'secondary',
		reviewed: 'default',
		approved: 'default'
	};

	// The selected persona lives in the URL so a filtered view can be linked and survives reload.
	const param = $derived(page.url.searchParams.get('persona'));
	const persona = $derived(personas.find((p) => p === param) ?? 'all');
	const visible = $derived(groups.filter((g) => persona === 'all' || g.persona === persona));

	const count = (p: Persona) => groups.filter((g) => g.persona === p).length;
	const statusCount = (status: DesignStatus) => visible.filter((g) => g.status === status).length;

	function selectPersona(value: string) {
		const query = value === 'all' ? '' : `?persona=${value}`;
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved path plus a query string
		goto(`${resolve('/design')}${query}`, { replaceState: true, noScroll: true, keepFocus: true });
	}
</script>

<svelte:head><title>Email Mark · Designs</title></svelte:head>

<main class="mx-auto max-w-5xl px-4 py-12">
	<h1 class="text-2xl font-semibold">Email Mark · Designs</h1>
	<p class="mt-2 max-w-2xl text-muted-foreground">
		Each screen group gets three options built with Svelte and shadcn-svelte, grounded in Mobbin
		research. The product owner picks one or a mix before the screen is built in the app.
	</p>
	<p class="mt-3">
		<Button variant="outline" size="sm" href={resolve('/design/promotions')}>
			Sample promotions in the sandboxed frame
		</Button>
	</p>

	<div class="mt-8 flex flex-wrap items-center justify-between gap-3">
		<Tabs.Root value={persona} onValueChange={selectPersona}>
			<Tabs.List aria-label="Persona">
				<Tabs.Trigger value="all"
					>All <span class="text-muted-foreground">{groups.length}</span></Tabs.Trigger
				>
				{#each personas as p (p)}
					<Tabs.Trigger value={p}>
						{personaLabels[p]} <span class="text-muted-foreground">{count(p)}</span>
					</Tabs.Trigger>
				{/each}
			</Tabs.List>
		</Tabs.Root>
		<ul
			class="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground"
			aria-label="Status summary"
		>
			{#each statuses as status (status)}
				<li>
					<span class="font-medium text-foreground">{statusCount(status)}</span>
					{statusLabels[status].toLowerCase()}
				</li>
			{/each}
		</ul>
	</div>

	<ul class="mt-6 space-y-4">
		{#each visible as group (group.slug)}
			<li>
				<Card.Root>
					<Card.Header>
						<Card.Title class="flex flex-wrap items-center gap-2">
							<span class="text-muted-foreground tabular-nums">{group.slug.slice(0, 2)}</span>
							{group.title}
							<Badge variant={statusVariants[group.status]}>{statusLabels[group.status]}</Badge>
						</Card.Title>
						<Card.Description>{group.scope}</Card.Description>
						<Card.Action class="flex items-center gap-2">
							<Badge variant="outline">{personaLabels[group.persona]}</Badge>
							<Button
								variant="link"
								class="h-auto p-0"
								href={issueUrl(group.issue)}
								target="_blank"
								rel="noreferrer"
							>
								Issue {group.issue}<ExternalLinkIcon class="size-3" />
							</Button>
						</Card.Action>
					</Card.Header>
					<Card.Content>
						{#if group.options.length === 0}
							<p class="text-sm text-muted-foreground">No designs yet.</p>
						{:else}
							<ul class="grid gap-x-6 gap-y-4 sm:grid-cols-2">
								{#each group.options as option (option.slug)}
									<li>
										<p class="flex items-center gap-2 font-medium">
											<a
												class="underline underline-offset-4"
												href={resolve('/design/[group]/[option]', {
													group: group.slug,
													option: option.slug
												})}
											>
												{option.title}
											</a>
											{#if option.chosen}<Badge>Chosen</Badge>{/if}
										</p>
										<p class="text-sm text-muted-foreground">{option.summary}</p>
										<p class="mt-1 text-xs text-muted-foreground">
											Mobbin:
											{#each option.mobbin as ref, index (ref.url)}
												{#if index > 0},
												{/if}
												<Button
													variant="link"
													class="h-auto p-0 text-xs"
													href={ref.url}
													target="_blank"
													rel="noreferrer"
													title={ref.taken}
												>
													{ref.app}
												</Button>
											{/each}
										</p>
									</li>
								{/each}
							</ul>
						{/if}
					</Card.Content>
				</Card.Root>
			</li>
		{/each}
	</ul>
</main>
