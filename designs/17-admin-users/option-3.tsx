'use client';

// 17 Admin users and audit log · Option 3: Search first
//
// One Activity page. A search box at the top finds a user and shows them above the log; the log
// below reads as sentences, filtered by chips you add one at a time with Add filter. Download
// takes what's shown.
//
// Mobbin references (researched through the Mobbin MCP):
// - PlanetScale — https://mobbin.com/screens/d7448333-6400-49dd-b11f-e48e4e229200
//   Taken: Add filter opening a small menu of what to filter by, one filter at a time.
// - Klaviyo — https://mobbin.com/screens/1f44450b-8a6f-4d19-83e8-24addf2ca0e8
//   Taken: a search box first, then filter chips, with the active one clearable in place.
// - Customer.io — https://mobbin.com/screens/decad923-b3e9-4e22-8166-7b20e6c22140
//   Taken: each event as one sentence naming who did what, with the time at the end.
import { DownloadIcon, PlusIcon, SearchIcon, XIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { AdminShell } from '@/designs/09-admin/parts/admin-shell';
import { AuditLines } from '@/designs/09-admin/parts/audit-lines';
import { UserDetail } from './parts/user-detail';
import {
	actors,
	auditActionLabels,
	downloadCsv,
	filterAudit,
	findUsers,
	noFilter,
	type AuditFilter
} from './parts/users';

const sinceLabels = { week: 'This week', month: 'This month' } as const;

export default function SearchFirst() {
	const [query, setQuery] = useState('');
	const [filter, setFilter] = useState<AuditFilter>(noFilter);
	const matches = query.trim() ? findUsers(query) : [];
	const [chosenId, setChosenId] = useState<string | null>(null);
	const chosen =
		matches.find((u) => u.id === chosenId) ?? (matches.length === 1 ? matches[0] : null);
	const events = filterAudit(filter);

	const chips = [
		filter.actor && {
			key: 'actor',
			label: `Who: ${filter.actor}`,
			clear: () => setFilter({ ...filter, actor: null })
		},
		filter.action && {
			key: 'action',
			label: `What: ${auditActionLabels[filter.action]}`,
			clear: () => setFilter({ ...filter, action: null })
		},
		filter.since !== 'all' && {
			key: 'since',
			label: sinceLabels[filter.since],
			clear: () => setFilter({ ...filter, since: 'all' })
		}
	].filter(Boolean) as { key: string; label: string; clear: () => void }[];

	return (
		<AdminShell title="Activity">
			<div className="mx-auto flex max-w-3xl flex-col gap-6 p-4 md:p-6">
				<div className="grid gap-2">
					<div className="relative">
						<SearchIcon className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
						<Input
							type="search"
							className="h-10 ps-9"
							placeholder="Find a user by name or email"
							aria-label="Find a user"
							value={query}
							onChange={(event) => {
								setQuery(event.target.value);
								setChosenId(null);
							}}
						/>
					</div>
					{query.trim() && !chosen ? (
						matches.length ? (
							<ul className="divide-y rounded-lg border text-sm">
								{matches.map((user) => (
									<li key={user.id}>
										<button
											type="button"
											className="flex w-full justify-between gap-3 p-3 text-start hover:bg-accent"
											onClick={() => setChosenId(user.id)}
										>
											<span className="font-medium">{user.name}</span>
											<span className="truncate text-muted-foreground">{user.email}</span>
										</button>
									</li>
								))}
							</ul>
						) : (
							<p className="text-sm text-muted-foreground">No one matches “{query}”.</p>
						)
					) : null}
					{chosen ? (
						<div className="rounded-lg border p-4">
							<UserDetail user={chosen} />
						</div>
					) : null}
				</div>
				<section aria-labelledby="log" className="grid gap-3">
					<div className="flex flex-wrap items-center gap-2">
						<h2 id="log" className="me-2 font-semibold">
							Audit log
						</h2>
						{chips.map((chip) => (
							<Button key={chip.key} variant="secondary" size="sm" onClick={chip.clear}>
								{chip.label}
								<XIcon aria-label="Remove filter" />
							</Button>
						))}
						<DropdownMenu>
							<DropdownMenuTrigger render={<Button variant="outline" size="sm" />}>
								<PlusIcon />
								Add filter
							</DropdownMenuTrigger>
							<DropdownMenuContent align="start" className="w-52">
								<DropdownMenuGroup>
									<DropdownMenuLabel>Who</DropdownMenuLabel>
									{actors.map((actor) => (
										<DropdownMenuItem key={actor} onClick={() => setFilter({ ...filter, actor })}>
											{actor}
										</DropdownMenuItem>
									))}
								</DropdownMenuGroup>
								<DropdownMenuSeparator />
								<DropdownMenuGroup>
									<DropdownMenuLabel>What</DropdownMenuLabel>
									{Object.entries(auditActionLabels).map(([value, label]) => (
										<DropdownMenuItem
											key={value}
											onClick={() =>
												setFilter({ ...filter, action: value as AuditFilter['action'] })
											}
										>
											{label}
										</DropdownMenuItem>
									))}
								</DropdownMenuGroup>
								<DropdownMenuSeparator />
								<DropdownMenuGroup>
									<DropdownMenuLabel>When</DropdownMenuLabel>
									{Object.entries(sinceLabels).map(([value, label]) => (
										<DropdownMenuItem
											key={value}
											onClick={() => setFilter({ ...filter, since: value as AuditFilter['since'] })}
										>
											{label}
										</DropdownMenuItem>
									))}
								</DropdownMenuGroup>
							</DropdownMenuContent>
						</DropdownMenu>
						<Button
							variant="ghost"
							size="sm"
							className="ms-auto"
							onClick={() => downloadCsv(events)}
						>
							<DownloadIcon />
							Download
						</Button>
					</div>
					<AuditLines events={events} />
				</section>
			</div>
		</AdminShell>
	);
}
