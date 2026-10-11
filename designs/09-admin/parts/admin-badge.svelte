<!-- One treatment per publisher or promotion status: an icon and a word, never colour alone. -->
<script lang="ts" module>
	import type { Component } from 'svelte';
	import BanIcon from '@lucide/svelte/icons/ban';
	import CircleCheckIcon from '@lucide/svelte/icons/circle-check';
	import ClockIcon from '@lucide/svelte/icons/clock';
	import EyeOffIcon from '@lucide/svelte/icons/eye-off';

	export const adminStatusInfo = {
		pending: { label: 'Waiting', icon: ClockIcon, class: 'text-amber-700 dark:text-amber-400' },
		approved: {
			label: 'Approved',
			icon: CircleCheckIcon,
			class: 'text-emerald-700 dark:text-emerald-400'
		},
		suspended: { label: 'Suspended', icon: BanIcon, class: 'text-destructive' },
		live: { label: 'Live', icon: CircleCheckIcon, class: 'text-emerald-700 dark:text-emerald-400' },
		removed: { label: 'Taken down', icon: EyeOffIcon, class: 'text-destructive' }
	} satisfies Record<string, { label: string; icon: Component; class: string }>;
</script>

<script lang="ts">
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { cn } from '$lib/utils.js';

	let { status, class: className }: { status: keyof typeof adminStatusInfo; class?: string } =
		$props();
	const info = $derived(adminStatusInfo[status]);
</script>

<Badge variant="outline" class={cn('gap-1', info.class, className)}>
	<info.icon />{info.label}
</Badge>
