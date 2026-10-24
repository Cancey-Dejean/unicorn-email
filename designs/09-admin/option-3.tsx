'use client';

// 09 Admin · Option 3: The log is the page
//
// Built on the shadcn dashboard-01 shell. One centred column: who is waiting, then the
// audit log by day. Everything else is found by name in a palette and acted on in a sheet.
//
// Mobbin references (researched through the Mobbin MCP):
// - Toggl Track — https://mobbin.com/screens/2deef352-1f6b-4757-a4c9-dcce106b0e6a
//   Taken: the audit log grouped under day headings, each line an author, an event and a time.
// - 7shifts — https://mobbin.com/screens/8b845427-b403-4eb7-87c9-aa771a00d378
//   Taken: each event as one sentence with the person first, in a single roomy column.
// - Vapi — https://mobbin.com/screens/593d7acd-2e16-4365-bcd6-02ce52f48f3b
//   Taken: a command palette with grouped results as the way to reach anything.
// - Fresha — https://mobbin.com/screens/849061eb-251c-49f8-99bc-7f4e6dda03d6
//   Taken: the confirmation lists what will stop working, then requires a "why" before the button.
import { SearchIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
	Command,
	CommandDialog,
	CommandEmpty,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
	CommandSeparator
} from '@/components/ui/command';
import { PublisherAvatar } from '@/designs/04-search-subscriptions/parts/publisher-avatar';
import type { AuditEvent } from '@/designs/mock/admin';
import { adminStatusInfo } from './parts/admin-badge';
import { AdminShell } from './parts/admin-shell';
import { sentence, useAdmin, type Subject } from './parts/admin-state';
import { ReasonDialog } from './parts/reason-dialog';
import { SubjectAction } from './parts/subject-action';
import { SubjectSheet } from './parts/subject-sheet';

const byDay = (events: AuditEvent[]) =>
	events.reduce<{ label: string; events: AuditEvent[] }[]>((groups, event) => {
		const last = groups.at(-1);
		if (last?.label === event.day) last.events.push(event);
		else groups.push({ label: event.day, events: [event] });
		return groups;
	}, []);

export default function TheLogIsThePage() {
	const admin = useAdmin();
	const [paletteOpen, setPaletteOpen] = useState(false);
	const days = byDay(admin.events);

	useEffect(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key === 'k' && (event.metaKey || event.ctrlKey)) {
				event.preventDefault();
				setPaletteOpen((open) => !open);
			}
		};
		window.addEventListener('keydown', onKeyDown);
		return () => window.removeEventListener('keydown', onKeyDown);
	}, []);

	const open = (subject: Subject) => {
		setPaletteOpen(false);
		admin.view(subject);
	};

	return (
		<>
			<AdminShell
				title="Admin"
				actions={
					<Button
						variant="outline"
						size="sm"
						className="text-muted-foreground"
						onClick={() => setPaletteOpen(true)}
					>
						<SearchIcon />
						<span className="max-sm:sr-only">Find a publisher or promotion</span>
						<kbd className="rounded border bg-muted px-1 font-sans text-[10px] max-sm:hidden">
							⌘K
						</kbd>
					</Button>
				}
			>
				<div className="mx-auto grid max-w-2xl gap-10 p-4 md:p-8">
					{admin.waiting.length > 0 ? (
						<section className="grid gap-3">
							<h2 className="text-sm font-medium">Waiting for approval</h2>
							<ul className="divide-y rounded-lg border text-sm">
								{admin.waiting.map((publisher) => (
									<li key={publisher.publisher.slug} className="flex items-center gap-3 p-3">
										<PublisherAvatar publisher={publisher.publisher} />
										<button
											type="button"
											className="min-w-0 flex-1 rounded-sm text-start outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
											onClick={() => open({ kind: 'publisher', publisher })}
										>
											<span className="block truncate font-medium underline-offset-4 hover:underline">
												{publisher.publisher.name}
											</span>
											<span className="block text-xs text-muted-foreground">
												Applied {publisher.since}
											</span>
										</button>
										<SubjectAction admin={admin} subject={{ kind: 'publisher', publisher }} />
									</li>
								))}
							</ul>
						</section>
					) : null}

					<section className="grid gap-6">
						<h2 className="text-sm font-medium">Audit log</h2>
						{days.map((day) => (
							<div key={day.label} className="grid gap-3">
								<h3 className="text-xs text-muted-foreground">{day.label}</h3>
								<ul className="grid gap-4 text-sm">
									{day.events.map((event) => (
										<li key={event.id} className="flex gap-3">
											<div className="min-w-0 flex-1">
												<p>
													<span className="font-medium">{event.actor}</span> {sentence(event)}
												</p>
												{event.reason ? (
													<p className="text-muted-foreground">
														{event.reason}
														{event.note ? ` · ${event.note}` : ''}
													</p>
												) : null}
											</div>
											<time className="shrink-0 text-xs text-muted-foreground tabular-nums">
												{event.time}
											</time>
										</li>
									))}
								</ul>
							</div>
						))}
					</section>
				</div>
			</AdminShell>

			<CommandDialog
				open={paletteOpen}
				onOpenChange={setPaletteOpen}
				title="Find a publisher or promotion"
				description="Open one to approve, suspend, take down or restore it."
			>
				<Command
					filter={(value, search) => (value.toLowerCase().includes(search.toLowerCase()) ? 1 : 0)}
				>
					<CommandInput placeholder="Find a publisher or promotion…" />
					<CommandList>
						<CommandEmpty>Nothing matches.</CommandEmpty>
						<CommandGroup heading="Publishers">
							{admin.publishers.map((publisher) => (
								<CommandItem
									key={publisher.publisher.slug}
									value={publisher.publisher.name}
									onSelect={() => open({ kind: 'publisher', publisher })}
								>
									<PublisherAvatar publisher={publisher.publisher} className="size-5" />
									<span className="min-w-0 flex-1 truncate">{publisher.publisher.name}</span>
									<span className="text-xs text-muted-foreground">
										{adminStatusInfo[publisher.status].label}
									</span>
								</CommandItem>
							))}
						</CommandGroup>
						<CommandSeparator />
						<CommandGroup heading="Promotions">
							{admin.promotions.map((promotion) => (
								<CommandItem
									key={promotion.id}
									value={`${promotion.promotion.title} · ${promotion.promotion.publisher.name}`}
									onSelect={() => open({ kind: 'promotion', promotion })}
								>
									<span className="min-w-0 flex-1 truncate">{promotion.promotion.title}</span>
									<span className="text-xs text-muted-foreground">
										{adminStatusInfo[promotion.status].label}
									</span>
								</CommandItem>
							))}
						</CommandGroup>
					</CommandList>
				</Command>
			</CommandDialog>

			<SubjectSheet admin={admin} />
			<ReasonDialog admin={admin} />
		</>
	);
}
