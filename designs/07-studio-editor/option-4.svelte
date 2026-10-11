<!--
	07 Studio editor · Option 4: Clean canvas

	Made after the product owner picked out the Lovable screen below as the layout to follow and
	said the first three options had too much on the page.

	Mobbin references (researched through the Mobbin MCP):
	- Lovable — https://mobbin.com/screens/ffab5d4d-65c1-420f-befc-05fd2e9bb2de
	  Taken: one slim bar and nothing else as chrome; a pill of view toggles in the middle with a
	  wide rounded field beside it; the preview as a large rounded canvas; and a Publish panel
	  that holds the fields and a one-line scan result with a count, with two buttons under it.
	- Bolt.new — https://mobbin.com/screens/c69383d1-1eab-438b-b9aa-a36dff219c28
	  Taken: Code and Preview as toggles rather than permanent, separately-titled panes.

	What is on screen by default: the name, two view toggles, one width control, the save state,
	Publish, the code and the preview. Everything else is one click away:
	- subject, preheader and checks: the Publish panel
	- rename, Tailwind, duplicate: the menu on the name
	- revisions: the history button
-->
<script lang="ts">
	import type { Component } from 'svelte';
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import CodeIcon from '@lucide/svelte/icons/code-xml';
	import EyeIcon from '@lucide/svelte/icons/eye';
	import HistoryIcon from '@lucide/svelte/icons/history';
	import MaximizeIcon from '@lucide/svelte/icons/maximize';
	import MonitorIcon from '@lucide/svelte/icons/panel-right';
	import RulerIcon from '@lucide/svelte/icons/ruler';
	import SmartphoneIcon from '@lucide/svelte/icons/smartphone';
	import TabletIcon from '@lucide/svelte/icons/tablet';
	import PromotionFrame from '$lib/components/promotion-frame.svelte';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import { Label } from '$lib/components/ui/label/index.js';
	import * as Popover from '$lib/components/ui/popover/index.js';
	import * as Resizable from '$lib/components/ui/resizable/index.js';
	import * as Sheet from '$lib/components/ui/sheet/index.js';
	import * as ToggleGroup from '$lib/components/ui/toggle-group/index.js';
	import { cn } from '$lib/utils.js';
	import Checks from './parts/checks.svelte';
	import CodePanel from './parts/code-panel.svelte';
	import ConflictBanner from './parts/conflict-banner.svelte';
	import {
		EditorState,
		saveStates,
		widthPresets,
		type SaveState,
		type WidthPreset
	} from './parts/editor-state.svelte';
	import History from './parts/history.svelte';
	import SaveStatus from './parts/save-status.svelte';

	const editor = new EditorState();

	// Code and Preview are independent toggles; at least one stays on.
	let views = $state(['code', 'preview']);
	const showCode = $derived(views.includes('code'));
	const showPreview = $derived(views.includes('preview'));

	let publishOpen = $state(false);
	let checksOpen = $state(false);

	const presetIcons: Record<WidthPreset, Component> = {
		pane: MonitorIcon,
		immersive: MaximizeIcon,
		tablet: TabletIcon,
		mobile: SmartphoneIcon,
		custom: RulerIcon
	};
	const preset = $derived(widthPresets.find((p) => p.value === editor.preset) ?? widthPresets[0]);
	const PresetIcon = $derived(presetIcons[editor.preset]);

	const checksLabel = $derived(
		editor.count.blocking
			? `${editor.count.blocking} to fix`
			: editor.count.warning
				? `${editor.count.warning} ${editor.count.warning === 1 ? 'warning' : 'warnings'}`
				: 'All passed'
	);
</script>

{#snippet preview()}
	<!-- The promotion is the one thing on the page with colour; it gets the room and the frame. -->
	<div class="flex h-full justify-center overflow-x-auto p-2 pl-1">
		<div
			class="h-full max-w-none shrink-0 overflow-hidden rounded-2xl border bg-background shadow-sm"
			style="width: {editor.width ? `${editor.width}px` : '100%'}"
		>
			<PromotionFrame promotion={editor.promotion} title="Live preview of {editor.name}" />
		</div>
	</div>
{/snippet}

<div class="flex h-svh flex-col bg-muted/60">
	<header class="grid h-14 shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-3 px-3">
		<!-- Left: where you are, and the two rarely-needed tools -->
		<div class="flex min-w-0 items-center gap-1">
			<Button variant="ghost" size="icon-sm" aria-label="Back to promotions">
				<ChevronLeftIcon />
			</Button>
			<DropdownMenu.Root>
				<DropdownMenu.Trigger>
					{#snippet child({ props })}
						<Button {...props} variant="ghost" size="sm" class="min-w-0 font-medium">
							<span class="truncate">{editor.name}</span>
							<ChevronDownIcon class="text-muted-foreground" />
						</Button>
					{/snippet}
				</DropdownMenu.Trigger>
				<DropdownMenu.Content align="start" class="w-60">
					<DropdownMenu.Item>Rename</DropdownMenu.Item>
					<DropdownMenu.Item>Duplicate</DropdownMenu.Item>
					<DropdownMenu.CheckboxItem bind:checked={editor.tailwind}>
						Use Tailwind CSS
					</DropdownMenu.CheckboxItem>
					<DropdownMenu.Separator />
					<!-- Design-review control: forces each save state so it can be seen. Not in the app. -->
					<DropdownMenu.Label class="text-xs font-normal text-muted-foreground">
						Design review: show a save state
					</DropdownMenu.Label>
					<DropdownMenu.RadioGroup
						value={editor.save}
						onValueChange={(value) => (editor.save = value as SaveState)}
					>
						{#each saveStates as state (state.value)}
							<DropdownMenu.RadioItem value={state.value}>{state.label}</DropdownMenu.RadioItem>
						{/each}
					</DropdownMenu.RadioGroup>
				</DropdownMenu.Content>
			</DropdownMenu.Root>

			<Sheet.Root>
				<Sheet.Trigger>
					{#snippet child({ props })}
						<Button {...props} variant="ghost" size="icon-sm" aria-label="Revision history">
							<HistoryIcon />
						</Button>
					{/snippet}
				</Sheet.Trigger>
				<Sheet.Content side="left">
					<Sheet.Header>
						<Sheet.Title>Revision history</Sheet.Title>
						<Sheet.Description>Every save is kept. Restore any of them.</Sheet.Description>
					</Sheet.Header>
					<div class="px-4"><History {editor} /></div>
				</Sheet.Content>
			</Sheet.Root>
		</div>

		<!-- Middle: what you are looking at, and how wide -->
		<div class="flex items-center gap-2">
			<ToggleGroup.Root
				type="multiple"
				size="sm"
				variant="outline"
				value={views}
				onValueChange={(next) => next.length && (views = next)}
				aria-label="Show"
				class="rounded-full bg-background"
			>
				<ToggleGroup.Item value="code" class="rounded-l-full pl-3">
					<CodeIcon /><span class="max-md:sr-only">Code</span>
				</ToggleGroup.Item>
				<ToggleGroup.Item value="preview" class="rounded-r-full pr-3">
					<EyeIcon /><span class="max-md:sr-only">Preview</span>
				</ToggleGroup.Item>
			</ToggleGroup.Root>

			<DropdownMenu.Root>
				<DropdownMenu.Trigger>
					{#snippet child({ props })}
						<Button
							{...props}
							variant="outline"
							size="sm"
							class="w-56 justify-start rounded-full bg-background font-normal max-lg:w-auto"
							aria-label="Preview width: {preset.label}"
						>
							<PresetIcon class="text-muted-foreground" />
							{preset.label}
							<span class="ml-auto text-muted-foreground tabular-nums max-lg:hidden">
								{editor.width ? `${editor.width} px` : 'Full width'}
							</span>
						</Button>
					{/snippet}
				</DropdownMenu.Trigger>
				<DropdownMenu.Content align="center" class="w-56">
					<DropdownMenu.RadioGroup
						value={editor.preset}
						onValueChange={(value) => (editor.preset = value as WidthPreset)}
					>
						{#each widthPresets as option (option.value)}
							<DropdownMenu.RadioItem value={option.value}>
								{option.label}
								<span class="ml-auto text-xs text-muted-foreground tabular-nums">
									{option.value === 'custom'
										? `${editor.customWidth} px`
										: option.width
											? `${option.width} px`
											: 'Full'}
								</span>
							</DropdownMenu.RadioItem>
						{/each}
					</DropdownMenu.RadioGroup>
					{#if editor.preset === 'custom'}
						<DropdownMenu.Separator />
						<div class="flex items-center gap-2 p-2">
							<Label for="custom-width" class="text-xs font-normal">Width</Label>
							<Input
								id="custom-width"
								type="number"
								min={240}
								max={1600}
								class="h-8"
								bind:value={editor.customWidth}
							/>
							<span class="text-xs text-muted-foreground">px</span>
						</div>
					{/if}
				</DropdownMenu.Content>
			</DropdownMenu.Root>
		</div>

		<!-- Right: is it safe, and the next step -->
		<div class="flex items-center justify-end gap-3">
			<span class="max-sm:hidden"><SaveStatus {editor} /></span>
			<Popover.Root bind:open={publishOpen}>
				<Popover.Trigger>
					{#snippet child({ props })}<Button {...props} size="sm">Publish</Button>{/snippet}
				</Popover.Trigger>
				<Popover.Content align="end" sideOffset={8} class="w-96 max-w-[calc(100vw-1rem)] p-0">
					<div class="grid gap-4 p-4">
						<h2 class="text-base font-semibold">Publish this promotion</h2>
						<div class="grid gap-1.5">
							<Label for="subject">Subject</Label>
							<Input id="subject" bind:value={editor.subject} oninput={() => editor.touch()} />
						</div>
						<div class="grid gap-1.5">
							<Label for="preheader">Preheader</Label>
							<Input
								id="preheader"
								placeholder="One line shown beside the subject"
								bind:value={editor.preheader}
								oninput={() => editor.touch()}
							/>
						</div>
					</div>

					<div class="border-t">
						<button
							type="button"
							class="flex w-full items-center gap-2 px-4 py-3 text-left text-sm font-medium hover:bg-accent/60"
							aria-expanded={checksOpen}
							onclick={() => (checksOpen = !checksOpen)}
						>
							Checks
							<Badge variant={editor.count.blocking ? 'destructive' : 'secondary'} class="ml-auto">
								{checksLabel}
							</Badge>
							<ChevronRightIcon
								class={cn(
									'size-4 text-muted-foreground motion-safe:transition-transform',
									checksOpen && 'rotate-90'
								)}
							/>
						</button>
						{#if checksOpen}
							<div class="max-h-64 overflow-y-auto border-t px-4 py-3"><Checks {editor} /></div>
						{/if}
					</div>

					<div class="grid grid-cols-2 gap-2 border-t p-4">
						<Button variant="secondary" onclick={() => (checksOpen = true)}>Review checks</Button>
						<Button disabled={!editor.canPublish}>Continue</Button>
					</div>
				</Popover.Content>
			</Popover.Root>
		</div>
	</header>

	<ConflictBanner {editor} />

	<main class="min-h-0 flex-1">
		{#if showCode && showPreview}
			<Resizable.PaneGroup direction="horizontal">
				<Resizable.Pane defaultSize={40} minSize={25}>
					<div class="h-full p-2 pr-1">
						<div class="h-full overflow-hidden rounded-2xl border bg-background">
							<CodePanel {editor} />
						</div>
					</div>
				</Resizable.Pane>
				<Resizable.Handle aria-label="Resize panels" class="bg-transparent" />
				<Resizable.Pane defaultSize={60} minSize={25}>{@render preview()}</Resizable.Pane>
			</Resizable.PaneGroup>
		{:else if showCode}
			<div class="h-full p-2">
				<div class="h-full overflow-hidden rounded-2xl border bg-background">
					<CodePanel {editor} />
				</div>
			</div>
		{:else}
			{@render preview()}
		{/if}
	</main>
</div>
