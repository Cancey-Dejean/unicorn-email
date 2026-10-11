<!-- A live, scaled-down preview of a template, rendered through the same sandboxed frame. -->
<script lang="ts">
	import PromotionFrame from '$lib/components/promotion-frame.svelte';
	import { cn } from '$lib/utils.js';
	import type { StudioTemplate } from '$designs/mock/studio';

	let { template, class: className }: { template: StudioTemplate; class?: string } = $props();
</script>

<div class={cn('relative aspect-4/3 overflow-hidden rounded-md border bg-white', className)}>
	<!-- Rendered at 4x size and scaled to a quarter, so it reads as a miniature of the real thing. -->
	<div class="pointer-events-none absolute top-0 left-0 size-[400%] origin-top-left scale-25">
		<PromotionFrame
			promotion={template.source}
			title="Preview of the {template.name} template"
			tabindex={-1}
			aria-hidden="true"
		/>
	</div>
</div>
