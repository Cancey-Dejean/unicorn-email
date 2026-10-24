import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { designs } from '@/designs';
import { isBuilt } from '@/designs/built';
import { groups } from '@/designs/registry';
import { OptionSwitcher } from './option-switcher';

// Every rebuilt design is prerendered; anything else is a 404 (see `find`).
export function generateStaticParams() {
	return Object.keys(designs).map((key) => {
		const [group, option] = key.split('/');
		return { group, option };
	});
}

function find(params: { group: string; option: string }) {
	const group = groups.find((g) => g.slug === params.group);
	const option = group?.options.find((o) => o.slug === params.option);
	const key = `${params.group}/${params.option}`;
	if (!group || !option || !isBuilt(params.group, params.option)) return null;
	return { group, option, Design: designs[key as keyof typeof designs] };
}

export async function generateMetadata({
	params
}: PageProps<'/design/[group]/[option]'>): Promise<Metadata> {
	const found = find(await params);
	return found ? { title: `${found.option.title} · ${found.group.title}` } : {};
}

export default function DesignPage({ params }: PageProps<'/design/[group]/[option]'>) {
	// Reading `params` inside a boundary keeps navigation between options instant.
	return (
		<Suspense>
			<DesignView params={params} />
		</Suspense>
	);
}

async function DesignView({ params }: Pick<PageProps<'/design/[group]/[option]'>, 'params'>) {
	const found = find(await params);
	if (!found) notFound();

	return (
		<>
			<found.Design />
			<OptionSwitcher group={found.group} current={found.option.slug} />
		</>
	);
}
