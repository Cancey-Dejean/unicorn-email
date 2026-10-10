<!-- One treatment per publication status: an icon and a word, never colour alone. -->
<script lang="ts" module>
	import type { Component } from 'svelte';
	import CalendarClockIcon from '@lucide/svelte/icons/calendar-clock';
	import CircleAlertIcon from '@lucide/svelte/icons/circle-alert';
	import CircleCheckIcon from '@lucide/svelte/icons/circle-check';
	import CirclePauseIcon from '@lucide/svelte/icons/circle-pause';
	import FilePenIcon from '@lucide/svelte/icons/file-pen';
	import LoaderCircleIcon from '@lucide/svelte/icons/loader-circle';
	import type { PublicationStatus } from '$designs/mock/studio';

	export const statusInfo: Record<
		PublicationStatus,
		{ label: string; icon: Component; class: string; iconClass?: string }
	> = {
		draft: { label: 'Draft', icon: FilePenIcon, class: 'text-muted-foreground' },
		scheduled: {
			label: 'Scheduled',
			icon: CalendarClockIcon,
			class: 'text-blue-700 dark:text-blue-400'
		},
		publishing: {
			label: 'Publishing',
			icon: LoaderCircleIcon,
			class: 'text-blue-700 dark:text-blue-400',
			iconClass: 'motion-safe:animate-spin'
		},
		published: {
			label: 'Published',
			icon: CircleCheckIcon,
			class: 'text-emerald-700 dark:text-emerald-400'
		},
		paused: { label: 'Paused', icon: CirclePauseIcon, class: 'text-amber-700 dark:text-amber-400' },
		failed: { label: 'Failed', icon: CircleAlertIcon, class: 'text-destructive' }
	};
</script>

<script lang="ts">
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { cn } from '$lib/utils.js';

	let { status, class: className }: { status: PublicationStatus; class?: string } = $props();
	const info = $derived(statusInfo[status]);
</script>

<Badge variant="outline" class={cn('gap-1', info.class, className)}>
	<info.icon class={info.iconClass} />{info.label}
</Badge>
