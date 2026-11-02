// 01 Overall direction · Option 2: Editorial feed
//
// Mobbin references (researched through the Mobbin MCP):
// - Substack — https://mobbin.com/screens/a73e691c-0ab5-4bfd-b0b6-7e4323728b03
//   Taken: slim sidebar, publication-first rows, thumbnail, unread dot, filter tabs.
// - Hashnode — https://mobbin.com/screens/5bb91bec-6f5a-40ab-a791-353c0c742fe3
//   Taken: avatar line above the headline, save action on the row.
import {
	ArchiveIcon,
	BadgeCheckIcon,
	CompassIcon,
	InboxIcon,
	Maximize2Icon,
	SearchIcon,
	StarIcon,
	UsersIcon
} from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { deliveries, publisherNames, unreadCount } from '@/designs/mock/data';

const nav = [
	{ name: 'Inbox', icon: <InboxIcon />, active: true },
	{ name: 'Favorites', icon: <StarIcon /> },
	{ name: 'Archive', icon: <ArchiveIcon /> },
	{ name: 'Discover', icon: <CompassIcon /> },
	{ name: 'Subscriptions', icon: <UsersIcon /> }
];

export default function EditorialFeed() {
	return (
		<div className="mx-auto flex min-h-svh max-w-6xl bg-background">
			<aside className="sticky top-0 hidden h-svh w-52 shrink-0 flex-col px-3 py-6 md:flex">
				<p className="px-3 font-serif text-2xl font-semibold tracking-tight">Unicorn Email</p>
				<nav aria-label="Main" className="mt-8 flex flex-col gap-1">
					{nav.map((item) => (
						<Button
							key={item.name}
							variant={item.active ? 'secondary' : 'ghost'}
							className="justify-start"
							aria-current={item.active ? 'page' : undefined}
						>
							{item.icon}
							{item.name}
						</Button>
					))}
				</nav>
				<div className="mt-auto flex items-center gap-2 px-3 text-sm">
					<Avatar className="size-8">
						<AvatarFallback className="text-xs">JD</AvatarFallback>
					</Avatar>
					Jane Doe
				</div>
			</aside>

			<main className="min-w-0 flex-1 px-4 py-6 sm:px-8">
				<div className="mx-auto max-w-2xl">
					<div className="flex items-center justify-between gap-4">
						<Tabs defaultValue="all">
							<TabsList>
								<TabsTrigger value="all">All</TabsTrigger>
								<TabsTrigger value="unread">Unread {unreadCount}</TabsTrigger>
								<TabsTrigger value="favorites">Favorites</TabsTrigger>
							</TabsList>
						</Tabs>
						<Button variant="outline" size="sm">
							<SearchIcon /> Search
						</Button>
					</div>

					{deliveries.map((delivery, index) => (
						<div key={delivery.id}>
							{index > 0 ? <Separator /> : null}
							<article className="flex gap-5 py-6">
								<div className="min-w-0 flex-1">
									<div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
										<Avatar className="size-5 rounded">
											<AvatarFallback
												className={cn(delivery.art, 'rounded text-[9px] text-stone-900')}
											>
												{delivery.initials}
											</AvatarFallback>
										</Avatar>
										<span className="truncate">{delivery.publisher}</span>
										<span className="ms-auto font-normal tracking-normal normal-case">
											{delivery.date}
										</span>
										{delivery.unread ? (
											<>
												<span className="size-2 rounded-full bg-blue-600" />
												<span className="sr-only">Unread</span>
											</>
										) : null}
									</div>
									<h2
										className={cn(
											'mt-2 font-serif text-xl leading-snug',
											delivery.unread ? 'font-semibold' : 'font-medium text-muted-foreground'
										)}
									>
										{delivery.title}
									</h2>
									<p className="mt-1 line-clamp-2 text-muted-foreground">{delivery.preheader}</p>
									<div className="-ms-2.5 mt-2 flex">
										<Button variant="ghost" size="sm">
											<StarIcon
												className={cn(delivery.favorite && 'fill-amber-500 text-amber-500')}
											/>
											{delivery.favorite ? 'Favorited' : 'Favorite'}
										</Button>
										<Button variant="ghost" size="sm">
											<ArchiveIcon /> Archive
										</Button>
										<Button variant="ghost" size="sm">
											<Maximize2Icon /> Full screen
										</Button>
									</div>
								</div>
								<div
									className={cn(delivery.art, 'h-24 w-32 shrink-0 rounded-lg sm:h-28 sm:w-40')}
								/>
							</article>
						</div>
					))}
				</div>
			</main>

			<aside className="sticky top-0 hidden h-svh w-60 shrink-0 px-4 py-6 xl:block">
				<p className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
					Following
				</p>
				<ul className="mt-3 space-y-3 text-sm">
					{publisherNames.map((publisher) => (
						<li key={publisher} className="flex items-center justify-between">
							{publisher}
							<BadgeCheckIcon
								className="size-4 text-emerald-700 dark:text-emerald-400"
								aria-label="Verified"
							/>
						</li>
					))}
				</ul>
			</aside>
		</div>
	);
}
