import type { Metadata } from 'next';
import { BrandsDirectory } from '@/components/brands/brands-directory';
import { SiteHeader } from '@/components/site-header';

export const metadata: Metadata = { title: 'Brands · Email Mark' };

export default function BrandsPage() {
	return (
		<>
			<SiteHeader title="Brands" />
			<BrandsDirectory />
		</>
	);
}
