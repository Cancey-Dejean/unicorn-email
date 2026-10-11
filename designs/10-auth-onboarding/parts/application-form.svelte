<!-- The publisher application: three required answers and two optional ones. -->
<script lang="ts">
	import { Button } from '$lib/components/ui/button/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import { Label } from '$lib/components/ui/label/index.js';
	import * as Select from '$lib/components/ui/select/index.js';
	import { Textarea } from '$lib/components/ui/textarea/index.js';
	import { cadences, categories, type AuthFlow } from './auth-flow.svelte';

	let { flow }: { flow: AuthFlow } = $props();
</script>

<form
	class="grid gap-5"
	onsubmit={(event) => {
		event.preventDefault();
		flow.apply();
	}}
>
	<div class="grid gap-2">
		<Label for="publisher-name">Publisher name</Label>
		<Input id="publisher-name" bind:value={flow.name} required placeholder="Alder & Oak" />
		<p class="text-xs text-muted-foreground">Shown on every promotion you send.</p>
	</div>
	<div class="grid gap-5 sm:grid-cols-2">
		<div class="grid gap-2">
			<Label for="category">Category</Label>
			<Select.Root type="single" bind:value={flow.category}>
				<Select.Trigger id="category" class="w-full" aria-required="true">
					{flow.category || 'Choose one'}
				</Select.Trigger>
				<Select.Content>
					{#each categories as category (category)}
						<Select.Item value={category}>{category}</Select.Item>
					{/each}
				</Select.Content>
			</Select.Root>
		</div>
		<div class="grid gap-2">
			<Label for="cadence">How often (optional)</Label>
			<Select.Root type="single" bind:value={flow.cadence}>
				<Select.Trigger id="cadence" class="w-full">{flow.cadence || 'Choose one'}</Select.Trigger>
				<Select.Content>
					{#each cadences as cadence (cadence)}
						<Select.Item value={cadence}>{cadence}</Select.Item>
					{/each}
				</Select.Content>
			</Select.Root>
		</div>
	</div>
	<div class="grid gap-2">
		<Label for="website">Website (optional)</Label>
		<Input id="website" type="url" bind:value={flow.website} placeholder="https://" />
	</div>
	<div class="grid gap-2">
		<Label for="about">What will you publish?</Label>
		<Textarea id="about" bind:value={flow.about} rows={3} required />
	</div>
	<div class="flex items-center justify-between gap-3">
		<Button type="button" variant="ghost" onclick={() => (flow.stage = 'persona')}>Back</Button>
		<Button type="submit" disabled={!flow.canApply}>Send application</Button>
	</div>
</form>
