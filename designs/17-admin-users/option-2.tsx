'use client';

// 17 Admin users and audit log · Option 2: Beside each other
//
// The same layout as Publishers (design 09): users down the left with a search box, the chosen
// one beside them with their own history from the audit log. The full audit log keeps its place
// in a sheet, now with filters as toggles and Export.
//
// Mobbin references (researched through the Mobbin MCP):
// - Canny — https://mobbin.com/screens/b0cc42bd-8c76-470d-ab23-7cdf0d36f195
//   Taken: a searchable list of people beside the chosen one's details.
// - Zoho CRM — https://mobbin.com/screens/072d6a70-598d-4195-97ed-c6c8b84d4be6
//   Taken: users on the left, the chosen user's details on the right, an Admin badge by the name.
// - Front — https://mobbin.com/screens/0c2efddc-d2d9-4a17-b589-34523d08e1d8
//   Taken: an audit log with filters in a row above it and Export beside them.
import { ArrowLeftIcon, DownloadIcon, HistoryIcon, SearchIcon } from 'lucide-react';
import { useState } from 'react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle
} from '@/components/ui/sheet';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { auditEvents } from '@/designs/mock/admin';
import { AdminShell } from '@/designs/09-admin/parts/admin-shell';
import { AuditLines } from '@/designs/09-admin/parts/audit-lines';
import { cn } from '@/lib/utils';
import { UserDetail } from './parts/user-detail';
import {
	auditActionLabels,
	downloadCsv,
	filterAudit,
	findUsers,
	noFilter,
	type AuditFilter
} from './parts/users';

export default function BesideEachOther() {
	const [query, setQuery] = useState('');
	const found = findUsers(query);
	const [selectedId, setSelectedId] = useState(found[0]?.id);
	const selected = found.find((u) => u.id === selectedId) ?? found[0];
	const [picked, setPicked] = useState(false);
	const [logOpen, setLogOpen] = useState(false);
	const [filter, setFilter] = useState<AuditFilter>(noFilter);
	const events = filterAudit(filter);
	// Their own history: what they did as an admin.
	const theirs = selected ? auditEvents.filter((e) => e.actor === selected.name) : [];

	return (
		<>
			<AdminShell
				title="Users"
				actions={
					<Button variant="outline" size="sm" onClick={() => setLogOpen(true)}>
						<HistoryIcon />
						Audit log
					</Button>
				}
			>
				<div className="flex h-full">
					<nav
						aria-label="Users"
						className={cn(
							'w-full shrink-0 overflow-y-auto p-2 md:w-72 md:border-e',
							picked && 'max-md:hidden'
						)}
					>
						<div className="relative p-1">
							<SearchIcon className="absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
							<Input
								type="search"
								className="ps-8"
								placeholder="Name or email"
								aria-label="Search users"
								value={query}
								onChange={(event) => setQuery(event.target.value)}
							/>
						</div>
						{found.length === 0 ? (
							<p className="p-3 text-sm text-muted-foreground">No one matches “{query}”.</p>
						) : (
							<ul className="mt-1 grid gap-1">
								{found.map((user) => (
									<li key={user.id}>
										<button
											type="button"
											aria-current={user.id === selected?.id ? 'true' : undefined}
											aria-label={`${user.name}, ${user.email}`}
											className="flex w-full items-center gap-3 rounded-md p-2 text-start hover:bg-accent aria-[current=true]:bg-accent"
											onClick={() => {
												setSelectedId(user.id);
												setPicked(true);
											}}
										>
											<Avatar className="size-8">
												<AvatarFallback>{user.initials}</AvatarFallback>
											</Avatar>
											<span className="min-w-0">
												<span className="block truncate text-sm font-medium">{user.name}</span>
												<span className="block truncate text-xs text-muted-foreground">
													{user.email}
												</span>
											</span>
										</button>
									</li>
								))}
							</ul>
						)}
					</nav>
					<section
						aria-label="User"
						className={cn('min-w-0 flex-1 overflow-y-auto p-4 md:p-6', !picked && 'max-md:hidden')}
					>
						<Button
							variant="ghost"
							size="sm"
							className="mb-3 md:hidden"
							onClick={() => setPicked(false)}
						>
							<ArrowLeftIcon />
							Users
						</Button>
						{selected ? (
							<div className="grid max-w-2xl gap-6">
								<UserDetail user={selected} />
								<section aria-labelledby="history" className="grid gap-3">
									<h3 id="history" className="text-sm font-medium">
										History
									</h3>
									<AuditLines events={theirs} />
								</section>
							</div>
						) : null}
					</section>
				</div>
			</AdminShell>
			<Sheet open={logOpen} onOpenChange={setLogOpen}>
				<SheetContent className="gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-lg">
					<SheetHeader>
						<SheetTitle>Audit log</SheetTitle>
						<SheetDescription>Every admin action, newest first.</SheetDescription>
					</SheetHeader>
					<div className="flex flex-col gap-3 overflow-y-auto p-4 pt-0">
						<ToggleGroup
							variant="outline"
							size="sm"
							value={[filter.action ?? 'any']}
							onValueChange={(value) =>
								setFilter({
									...filter,
									action:
										!value[0] || value[0] === 'any' ? null : (value[0] as AuditFilter['action'])
								})
							}
							aria-label="What"
							className="flex-wrap"
						>
							<ToggleGroupItem value="any">All</ToggleGroupItem>
							{Object.entries(auditActionLabels).map(([value, label]) => (
								<ToggleGroupItem key={value} value={value}>
									{label}
								</ToggleGroupItem>
							))}
						</ToggleGroup>
						<div className="flex items-center gap-2">
							<ToggleGroup
								variant="outline"
								size="sm"
								value={[filter.since]}
								onValueChange={(value) =>
									value[0] && setFilter({ ...filter, since: value[0] as AuditFilter['since'] })
								}
								aria-label="When"
							>
								<ToggleGroupItem value="all">Any time</ToggleGroupItem>
								<ToggleGroupItem value="month">Month</ToggleGroupItem>
								<ToggleGroupItem value="week">Week</ToggleGroupItem>
							</ToggleGroup>
							<Button
								variant="outline"
								size="sm"
								className="ms-auto"
								onClick={() => downloadCsv(events)}
							>
								<DownloadIcon />
								Export
							</Button>
						</div>
						<AuditLines events={events} />
					</div>
				</SheetContent>
			</Sheet>
		</>
	);
}
