<script lang="ts">
	import { cn } from '$lib/utils.js';

	let { class: className }: { class?: string } = $props();
</script>

<span class={cn('flex items-center gap-2 font-semibold', className)}>
	<span
		class="grid size-7 place-items-center rounded-lg bg-primary text-sm font-bold text-primary-foreground"
	>
		E
	</span>
	Email Mark
</span>
