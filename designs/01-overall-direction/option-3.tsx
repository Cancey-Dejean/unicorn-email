// 01 Overall direction · Option 3: Showcase inbox
//
// Mobbin references (researched through the Mobbin MCP):
// - Givingli — https://mobbin.com/screens/17d1e6c9-66db-464a-bb1f-19b076c63b76
//   Taken: icon navigation, edge-to-edge pane, floating pill controls.
// - Matter — https://mobbin.com/screens/2214f7f4-9b62-422f-af70-66977abd72ea
//   Taken: image-forward cards with overlaid titles on a dark canvas.
import {
	ArchiveIcon,
	ArrowLeftIcon,
	CheckIcon,
	CompassIcon,
	InboxIcon,
	Maximize2Icon,
	StarIcon
} from 'lucide-react';
import { PromotionFrame } from '@/components/promotion-frame';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { deliveries, frameTitle, unreadCount } from '@/designs/mock/data';

const nav = [
	{ name: 'Inbox', icon: <InboxIcon className="size-5" />, active: true },
	{ name: 'Saved', icon: <StarIcon className="size-5" /> },
	{ name: 'Archive', icon: <ArchiveIcon className="size-5" /> },
	{ name: 'Discover', icon: <CompassIcon className="size-5" /> }
];

export default function ShowcaseInbox() {
	const selected = deliveries[0];
	return (
		// The `dark` class switches every shadcn/ui token to the dark theme for this design.
		<div className="dark flex h-svh overflow-hidden bg-background text-sm text-foreground">
			<aside className="hidden w-18 shrink-0 flex-col items-center gap-2 py-4 md:flex">
				<span className="grid size-9 place-items-center rounded-xl bg-primary text-base font-black text-primary-foreground">
					U
				</span>
				<nav aria-label="Main" className="mt-4 flex flex-col gap-1">
					{nav.map((item) => (
						<Button
							key={item.name}
							variant={item.active ? 'secondary' : 'ghost'}
							className="h-auto w-14 flex-col gap-1 rounded-xl py-2 text-[10px]"
							aria-current={item.active ? 'page' : undefined}
						>
							{item.icon}
							{item.name}
						</Button>
					))}
				</nav>
				<Avatar className="mt-auto size-8">
					<AvatarFallback className="text-xs">JD</AvatarFallback>
				</Avatar>
			</aside>

			<section aria-label="Inbox" className="flex w-full shrink-0 flex-col md:w-80">
				<header className="flex items-center justify-between px-4 pt-5 pb-3">
					<h1 className="text-2xl font-bold tracking-tight">Inbox</h1>
					<Badge variant="secondary">{unreadCount} new</Badge>
				</header>
				<ScrollArea className="min-h-0 flex-1">
					<ul className="space-y-2 px-3 pb-4">
						{deliveries.map((delivery) => (
							<li key={delivery.id}>
								<button
									type="button"
									aria-current={delivery.id === selected.id ? 'true' : undefined}
									aria-label={`${delivery.publisher}: ${delivery.title}${delivery.unread ? ', new' : ''}`}
									className={cn(
										'relative block w-full overflow-hidden rounded-2xl text-start',
										delivery.id === selected.id && 'ring-2 ring-ring'
									)}
								>
									<div className={cn(delivery.art, 'h-28')} />
									<div className="absolute inset-0 flex flex-col justify-end bg-linear-to-t from-black/90 via-black/30 to-transparent p-3 text-white">
										<p className="flex items-center gap-2 text-[11px] text-white/80">
											{delivery.unread ? (
												<Badge className="h-4 px-1.5 text-[10px]">New</Badge>
											) : null}
											<span className="truncate">{delivery.publisher}</span>
											<span className="ms-auto">{delivery.date}</span>
										</p>
										<p className="mt-0.5 truncate text-[15px] font-semibold">{delivery.title}</p>
									</div>
								</button>
							</li>
						))}
					</ul>
				</ScrollArea>
			</section>

			<main className="relative m-2 hidden flex-1 overflow-hidden rounded-3xl bg-white md:block">
				<div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between p-4">
					<Button variant="secondary" size="sm" className="rounded-full">
						<ArrowLeftIcon /> Inbox
					</Button>
					<div className="flex gap-2">
						<Button variant="secondary" size="sm" className="rounded-full">
							<StarIcon /> Save
						</Button>
						<Button variant="secondary" size="sm" className="rounded-full">
							<ArchiveIcon /> Archive
						</Button>
						<Button size="sm" className="rounded-full">
							<Maximize2Icon /> Full screen
						</Button>
					</div>
				</div>
				<PromotionFrame promotion={selected.promotion} title={frameTitle(selected.promotion)} />
				<div className="absolute inset-x-4 bottom-4 flex items-center gap-3 rounded-2xl bg-background/90 px-4 py-3 backdrop-blur">
					<Avatar className="size-9">
						<AvatarFallback className={cn(selected.art, 'text-xs font-bold text-stone-900')}>
							{selected.initials}
						</AvatarFallback>
					</Avatar>
					<div className="min-w-0">
						<p className="truncate font-semibold">{selected.title}</p>
						<p className="text-xs text-muted-foreground">
							{selected.publisher} · Verified · Today, {selected.date}
						</p>
					</div>
					<Button variant="outline" size="sm" className="ms-auto rounded-full">
						Following <CheckIcon />
					</Button>
				</div>
			</main>
		</div>
	);
}
