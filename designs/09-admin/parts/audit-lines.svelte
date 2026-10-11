<!-- Audit events as plain sentences: who did what, why, and when. Read-only. -->
<script lang="ts">
	import type { AuditEvent } from '$designs/mock/admin';
	import { sentence } from './admin-state.svelte';

	let { events }: { events: AuditEvent[] } = $props();
</script>

{#if events.length === 0}
	<p class="text-sm text-muted-foreground">Nothing yet.</p>
{:else}
	<ul class="grid gap-3 text-sm">
		{#each events as event (event.id)}
			<li class="flex gap-3">
				<div class="min-w-0 flex-1">
					<p><span class="font-medium">{event.actor}</span> {sentence(event)}</p>
					{#if event.reason}
						<p class="text-muted-foreground">
							{event.reason}{event.note ? ` · ${event.note}` : ''}
						</p>
					{/if}
				</div>
				<time class="shrink-0 text-xs text-muted-foreground tabular-nums">
					{event.day === 'Today' ? event.time : event.day}
				</time>
			</li>
		{/each}
	</ul>
{/if}
