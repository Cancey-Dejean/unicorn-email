<!-- The audience is only ever a total. No names, no list. -->
<script lang="ts">
	import UsersIcon from '@lucide/svelte/icons/users';
	import type { PublishFlow } from './publish-flow.svelte';

	let { flow }: { flow: PublishFlow } = $props();
</script>

<div class="flex items-start gap-3 text-sm">
	<UsersIcon class="mt-0.5 size-4 shrink-0 text-muted-foreground" />
	<p>
		<span class="font-medium tabular-nums">{flow.audienceLabel} followers</span> of
		{flow.publisher.name} will receive it.
		<span class="block text-muted-foreground">
			Counted again when it goes out, so anyone who unfollows before then is skipped.
		</span>
	</p>
</div>
