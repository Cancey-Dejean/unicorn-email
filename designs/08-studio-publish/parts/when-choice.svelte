<!-- Now or later, as two plain choices; the date and time appear only when they are needed. -->
<script lang="ts">
	import { Input } from '$lib/components/ui/input/index.js';
	import { Label } from '$lib/components/ui/label/index.js';
	import { cn } from '$lib/utils.js';
	import type { PublishFlow } from './publish-flow.svelte';

	let { flow }: { flow: PublishFlow } = $props();
	const choices = [
		{ value: 'now', title: 'Now', hint: 'Starts as soon as you confirm' },
		{ value: 'later', title: 'Later', hint: 'Pick a date and time' }
	] as const;
</script>

<fieldset class="grid gap-3">
	<legend class="sr-only">When to publish</legend>
	<div class="grid grid-cols-2 gap-2">
		{#each choices as choice (choice.value)}
			<label
				class={cn(
					'cursor-pointer rounded-lg border p-3 text-sm has-focus-visible:ring-2 has-focus-visible:ring-ring',
					flow.when === choice.value && 'border-primary bg-accent/50'
				)}
			>
				<input type="radio" class="sr-only" value={choice.value} bind:group={flow.when} />
				<span class="block font-medium">{choice.title}</span>
				<span class="block text-muted-foreground">{choice.hint}</span>
			</label>
		{/each}
	</div>
	{#if flow.when === 'later'}
		<div class="grid grid-cols-2 gap-2">
			<div class="grid gap-1.5">
				<Label for="publish-date">Date</Label>
				<Input id="publish-date" type="date" bind:value={flow.date} />
			</div>
			<div class="grid gap-1.5">
				<Label for="publish-time">Time</Label>
				<Input id="publish-time" type="time" bind:value={flow.time} />
			</div>
		</div>
		<p class="text-xs text-muted-foreground">Your time zone, Eastern Time.</p>
	{/if}
</fieldset>
