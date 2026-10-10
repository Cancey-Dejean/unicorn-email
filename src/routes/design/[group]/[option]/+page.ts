import { error } from '@sveltejs/kit';
import type { Component } from 'svelte';
import { groups } from '$designs/registry';
import type { PageLoad } from './$types';

const designs = import.meta.glob<{ default: Component }>('/designs/*/*.svelte');

export const load: PageLoad = async ({ params }) => {
	const group = groups.find((g) => g.slug === params.group);
	const option = group?.options.find((o) => o.slug === params.option);
	const loader = designs[`/designs/${params.group}/${params.option}.svelte`];
	if (!group || !option || !loader) error(404, 'Design not found');

	return { group, option, component: (await loader()).default };
};
