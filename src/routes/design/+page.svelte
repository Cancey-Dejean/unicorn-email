<script lang="ts">
	import { resolve } from '$app/paths';
	import ExternalLinkIcon from '@lucide/svelte/icons/external-link';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import { groups } from '$designs/registry';
</script>

<svelte:head><title>Email Mark · Designs</title></svelte:head>

<main class="mx-auto max-w-5xl px-4 py-12">
	<h1 class="text-2xl font-semibold">Email Mark · Designs</h1>
	<p class="mt-2 max-w-2xl text-muted-foreground">
		Each screen group gets three options built with Svelte and shadcn-svelte, grounded in Mobbin
		research. The product owner picks one or a mix before the screen is built in the app.
	</p>

	{#each groups as group (group.slug)}
		<section class="mt-10">
			<h2 class="text-sm font-semibold tracking-widest text-muted-foreground uppercase">
				{group.slug.slice(0, 2)} · {group.title}
			</h2>
			<ul class="mt-3 grid gap-3 sm:grid-cols-2">
				{#each group.options as option (option.slug)}
					<li>
						<Card.Root class="h-full">
							<Card.Header>
								<Card.Title class="flex items-center gap-2">
									<a
										class="underline-offset-4 hover:underline"
										href={resolve('/design/[group]/[option]', {
											group: group.slug,
											option: option.slug
										})}
									>
										{option.title}
									</a>
									{#if option.chosen}<Badge>Chosen</Badge>{/if}
								</Card.Title>
								<Card.Description>{option.summary}</Card.Description>
							</Card.Header>
							<Card.Content>
								<p class="text-xs font-medium text-muted-foreground">Mobbin references</p>
								<ul class="mt-1 space-y-1 text-sm">
									{#each option.mobbin as ref (ref.url)}
										<li>
											<Button
												variant="link"
												class="h-auto p-0"
												href={ref.url}
												target="_blank"
												rel="noreferrer"
											>
												{ref.app}<ExternalLinkIcon class="size-3" />
											</Button>
											<span class="text-muted-foreground">— {ref.taken}</span>
										</li>
									{/each}
								</ul>
							</Card.Content>
						</Card.Root>
					</li>
				{/each}
			</ul>
		</section>
	{/each}
</main>
