import { ChevronDownIcon, SearchIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function InboxFilters({ showSearch = false }: { showSearch?: boolean }) {
	return (
		<>
			{showSearch ? (
				<div className="relative hidden sm:block">
					<SearchIcon className="absolute start-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
					<Input className="h-8 w-44 ps-7" placeholder="Search" aria-label="Search inbox" />
				</div>
			) : null}
			<Button variant="outline" size="sm">
				All publishers <ChevronDownIcon />
			</Button>
			<Button variant="outline" size="sm">
				Unread only
			</Button>
		</>
	);
}
