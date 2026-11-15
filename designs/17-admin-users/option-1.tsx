'use client';

// 17 Admin users and audit log · Option 1: Two tables
//
// Users and Audit log are two pages of the admin, each a plain table. Users has a search box;
// a row opens the user in a side sheet. The audit log has a menu per filter and Export CSV, which
// downloads exactly the rows on screen.
//
// Mobbin references (researched through the Mobbin MCP):
// - Supabase — https://mobbin.com/screens/0cb2b22a-4a91-4251-a2eb-ca8b23c82071
//   Taken: a users table searched by email, with the chosen user in a panel on the right.
// - Vanta — https://mobbin.com/screens/41659ab7-5710-4abf-91ca-c6bf482c9b0b
//   Taken: an event log with one dropdown per filter, a date range and Export CSV beside them.
// - Productboard — https://mobbin.com/screens/eee7005c-5aaf-4816-b7c8-1f5f6e5d64de
//   Taken: a quiet table of name and email rows, opening into a side sheet.
import { DownloadIcon, SearchIcon } from 'lucide-react';
import { useState } from 'react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select';
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle
} from '@/components/ui/sheet';
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow
} from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AdminShell } from '@/designs/09-admin/parts/admin-shell';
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

const sinceLabels = { all: 'Any time', week: 'This week', month: 'This month' } as const;

export default function TwoTables() {
	const [page, setPage] = useState<'users' | 'audit'>('users');
	const [query, setQuery] = useState('');
	const [openId, setOpenId] = useState<string | null>(null);
	const [filter, setFilter] = useState<AuditFilter>(noFilter);
	const found = findUsers(query);
	const opened = found.find((u) => u.id === openId) ?? null;
	const events = filterAudit(filter);

	return (
		<AdminShell title={page === 'users' ? 'Users' : 'Audit log'}>
			<div className="mx-auto flex max-w-5xl flex-col gap-4 p-4 md:p-6">
				<Tabs value={page} onValueChange={(value) => setPage(value as typeof page)}>
					<TabsList>
						<TabsTrigger value="users">Users</TabsTrigger>
						<TabsTrigger value="audit">Audit log</TabsTrigger>
					</TabsList>
				</Tabs>
				{page === 'users' ? (
					<>
						<div className="relative max-w-sm">
							<SearchIcon className="absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
							<Input
								type="search"
								className="ps-8"
								placeholder="Search by name or email"
								aria-label="Search users"
								value={query}
								onChange={(event) => setQuery(event.target.value)}
							/>
						</div>
						<div className="overflow-hidden rounded-lg border">
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>User</TableHead>
										<TableHead className="max-md:hidden">Publishers</TableHead>
										<TableHead className="max-sm:hidden">Joined</TableHead>
										<TableHead className="text-end max-sm:hidden">Follows</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{found.length === 0 ? (
										<TableRow>
											<TableCell colSpan={4} className="text-muted-foreground">
												No one matches “{query}”.
											</TableCell>
										</TableRow>
									) : null}
									{found.map((user) => (
										<TableRow key={user.id}>
											<TableCell>
												<button
													type="button"
													className="flex items-center gap-3 text-start"
													aria-label={`${user.name}, ${user.email}`}
													onClick={() => setOpenId(user.id)}
												>
													<Avatar className="size-8">
														<AvatarFallback>{user.initials}</AvatarFallback>
													</Avatar>
													<span className="min-w-0">
														<span className="block font-medium hover:underline">{user.name}</span>
														<span className="block truncate text-xs text-muted-foreground">
															{user.email}
														</span>
													</span>
												</button>
											</TableCell>
											<TableCell className="text-muted-foreground max-md:hidden">
												{user.memberships.map((m) => m.name).join(', ') || '—'}
											</TableCell>
											<TableCell className="text-muted-foreground max-sm:hidden">
												{user.joined}
											</TableCell>
											<TableCell className="text-end tabular-nums max-sm:hidden">
												{user.follows}
											</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
						</div>
					</>
				) : (
					<>
						<div className="flex flex-wrap items-center gap-2">
							<Select
								value={filter.actor ?? 'any'}
								onValueChange={(value) =>
									setFilter({ ...filter, actor: value === 'any' ? null : (value as string) })
								}
							>
								<SelectTrigger size="sm" aria-label="Who">
									{filter.actor ?? 'Anyone'}
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="any">Anyone</SelectItem>
									{actors.map((actor) => (
										<SelectItem key={actor} value={actor}>
											{actor}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
							<Select
								value={filter.action ?? 'any'}
								onValueChange={(value) =>
									setFilter({
										...filter,
										action: value === 'any' ? null : (value as AuditFilter['action'])
									})
								}
							>
								<SelectTrigger size="sm" aria-label="What">
									{filter.action ? auditActionLabels[filter.action] : 'Any action'}
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="any">Any action</SelectItem>
									{Object.entries(auditActionLabels).map(([value, label]) => (
										<SelectItem key={value} value={value}>
											{label}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
							<Select
								value={filter.since}
								onValueChange={(value) =>
									setFilter({ ...filter, since: value as AuditFilter['since'] })
								}
							>
								<SelectTrigger size="sm" aria-label="When">
									{sinceLabels[filter.since]}
								</SelectTrigger>
								<SelectContent>
									{Object.entries(sinceLabels).map(([value, label]) => (
										<SelectItem key={value} value={value}>
											{label}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
							<Button
								variant="outline"
								size="sm"
								className="ms-auto"
								onClick={() => downloadCsv(events)}
							>
								<DownloadIcon />
								Export CSV
							</Button>
						</div>
						<div className="overflow-hidden rounded-lg border">
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>When</TableHead>
										<TableHead>Who</TableHead>
										<TableHead>What</TableHead>
										<TableHead className="max-md:hidden">Reason</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{events.length === 0 ? (
										<TableRow>
											<TableCell colSpan={4} className="text-muted-foreground">
												Nothing matches these filters.
											</TableCell>
										</TableRow>
									) : null}
									{events.map((event) => (
										<TableRow key={event.id}>
											<TableCell className="text-muted-foreground tabular-nums">
												{event.day} {event.time}
											</TableCell>
											<TableCell>{event.actor}</TableCell>
											<TableCell className="whitespace-normal">
												{auditActionLabels[event.action]} {event.target}
											</TableCell>
											<TableCell className="text-muted-foreground max-md:hidden">
												{event.reason ?? '—'}
											</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
						</div>
						<p className="text-xs text-muted-foreground">
							Export downloads the rows shown, without notes. Notes stay in the app.
						</p>
					</>
				)}
			</div>
			<Sheet open={opened !== null} onOpenChange={(open) => !open && setOpenId(null)}>
				<SheetContent className="data-[side=right]:w-full data-[side=right]:sm:max-w-lg">
					<SheetHeader className="sr-only">
						<SheetTitle>{opened?.name}</SheetTitle>
						<SheetDescription>User details</SheetDescription>
					</SheetHeader>
					<div className="overflow-y-auto p-6 pt-12">
						{opened ? <UserDetail user={opened} /> : null}
					</div>
				</SheetContent>
			</Sheet>
		</AdminShell>
	);
}
