import { SearchXIcon } from 'lucide-react';
import Link from 'next/link';
import { SiteHeader } from '@/components/site-header';
import { Button } from '@/components/ui/button';
import {
	Empty,
	EmptyContent,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle
} from '@/components/ui/empty';

// A brand or email a visitor may not see (unknown, suspended, private or taken down), inside
// the brands shell so Sign in and the way back to Brands stay on screen.
export default function BrandNotFound() {
	return (
		<>
			<SiteHeader title="Brands" />
			<Empty className="flex-1">
				<EmptyHeader>
					<EmptyMedia variant="icon">
						<SearchXIcon />
					</EmptyMedia>
					<EmptyTitle>This page could not be found</EmptyTitle>
					<EmptyDescription>
						The brand or email may have moved, or isn’t public any more.
					</EmptyDescription>
				</EmptyHeader>
				<EmptyContent>
					<Button variant="outline" nativeButton={false} render={<Link href="/brands" />}>
						See all brands
					</Button>
				</EmptyContent>
			</Empty>
		</>
	);
}
