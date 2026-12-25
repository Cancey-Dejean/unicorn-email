'use client';

// The guides, one to a tab. The open one is in the address (`/guides#designers`), so a link can
// open any of them.
import Link from 'next/link';
import { useSyncExternalStore } from 'react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { guides, roles, type Guide } from './guides';

const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
	listeners.add(listener);
	window.addEventListener('hashchange', listener);
	return () => {
		listeners.delete(listener);
		window.removeEventListener('hashchange', listener);
	};
}

/** The guide in the address, or the first; and a way to open another. */
function useOpenGuide() {
	const hash = useSyncExternalStore(
		subscribe,
		() => window.location.hash.slice(1),
		() => ''
	);
	const open = (id: string) => {
		window.history.replaceState(null, '', `#${id}`);
		// Changing the address this way sends no event.
		for (const listener of listeners) listener();
	};
	return [guides.some((g) => g.id === hash) ? hash : guides[0].id, open] as const;
}

function GuideSection({ guide, canOpen }: { guide: Guide; canOpen: boolean }) {
	return (
		<section aria-labelledby={`${guide.id}-title`} className="rounded-xl border p-4 text-sm sm:p-6">
			<div className="flex flex-wrap items-start justify-between gap-3">
				<div className="min-w-0 flex-1 basis-64">
					<h2 id={`${guide.id}-title`} className="text-base font-medium">
						{guide.title}
					</h2>
					<p className="mt-1 text-muted-foreground">{guide.about}</p>
				</div>
				{canOpen ? (
					<Button
						size="sm"
						variant="outline"
						nativeButton={false}
						render={<Link href={guide.page.href} />}
					>
						{guide.page.label}
					</Button>
				) : null}
			</div>
			<p className="mt-4">
				<span className="font-medium">Who can do this:</span>{' '}
				<span className="text-muted-foreground">{guide.who}</span>
			</p>
			<ol className="mt-4 grid gap-3">
				{guide.steps.map((step, i) => (
					<li key={i} className="flex gap-3">
						<span
							aria-hidden
							className="grid size-6 shrink-0 place-items-center rounded-full bg-muted text-xs font-medium tabular-nums"
						>
							{i + 1}
						</span>
						<span className="min-w-0 pt-0.5 text-muted-foreground">{step}</span>
					</li>
				))}
			</ol>
			<h3 className="mt-6 font-medium">Good to know</h3>
			<ul className="mt-2 grid list-disc gap-1.5 ps-5 text-muted-foreground">
				{guide.notes.map((note, i) => (
					<li key={i}>{note}</li>
				))}
			</ul>
		</section>
	);
}

/** `canOpen`: whether the reader is in a brand, so its studio pages open for them. */
export function GuidesPage({ canOpen }: { canOpen: boolean }) {
	const [open, setOpen] = useOpenGuide();
	return (
		<div className="mx-auto grid max-w-3xl gap-6 p-4 lg:p-8">
			<p className="text-sm text-muted-foreground">Short how-tos for running a brand.</p>
			<Tabs value={open} onValueChange={(value) => setOpen(String(value))} className="gap-4">
				<TabsList aria-label="Guides">
					{guides.map((guide) => (
						<TabsTrigger key={guide.id} value={guide.id}>
							{guide.tab}
						</TabsTrigger>
					))}
				</TabsList>
				{guides.map((guide) => (
					<TabsContent key={guide.id} value={guide.id}>
						<GuideSection guide={guide} canOpen={canOpen} />
					</TabsContent>
				))}
			</Tabs>
			<section aria-labelledby="roles-title" className="text-sm">
				<h2 id="roles-title" className="text-base font-medium">
					What each role can do
				</h2>
				<dl className="mt-3 divide-y rounded-xl border">
					{roles.map((role) => (
						<div key={role.label} className="grid gap-1 p-4 sm:grid-cols-[7rem_1fr]">
							<dt className="font-medium">{role.label}</dt>
							<dd className="text-muted-foreground">{role.can}</dd>
						</div>
					))}
				</dl>
			</section>
		</div>
	);
}
