'use client';

// 14 Privacy policy · Option 2: Contents beside the text
//
// A contents list stays beside the text on a wide screen, so any section is one click away, and
// sits above the text on a phone. Sign-up has the line below the button, and the policy is linked
// from a quiet footer too.
//
// Mobbin references (researched through the Mobbin MCP):
// - Devin — https://mobbin.com/screens/c3936cdb-13b2-4b54-b2a2-c7ccf723dd1b
//   Taken: a list of sections down the left of a long document, with the current one marked.
// - The New York Times — https://mobbin.com/screens/15672867-8ff4-42bb-a3f4-1fdeacf78708
//   Taken: a short plain list on the left, the heading and text on the right.
// - Workable — https://mobbin.com/screens/d9f5a690-d4fe-48c8-b7fb-7e9ef42660d8
//   Taken: a line under the sign-up form, and Privacy policy in a footer below the card.
import { useState } from 'react';
import { cn } from '@/lib/utils';
import {
	bodyClass,
	lastUpdated,
	PolicyLink,
	sections,
	SignUpCard,
	usePolicyView
} from './parts/policy';

export default function ContentsBesideTheText() {
	const { view, picker } = usePolicyView();
	const [current, setCurrent] = useState(sections[0].id);
	if (view === 'sign-up') {
		return (
			<>
				<SignUpCard
					below={
						<p className="text-center text-xs text-muted-foreground">
							By signing up, you agree that we handle your data as our <PolicyLink /> says.
						</p>
					}
				/>
				<footer className="fixed inset-x-0 bottom-0 flex justify-center p-4 text-xs text-muted-foreground">
					<PolicyLink>Privacy</PolicyLink>
				</footer>
				{picker}
			</>
		);
	}
	return (
		<main className="mx-auto grid w-full max-w-5xl gap-8 px-4 py-10 lg:grid-cols-[14rem_1fr]">
			<nav aria-label="On this page" className="lg:sticky lg:top-10 lg:self-start">
				<ul className="space-y-0.5 text-sm">
					{sections.map((section) => (
						<li key={section.id}>
							<a
								href={`#${section.id}`}
								onClick={() => setCurrent(section.id)}
								aria-current={current === section.id ? 'location' : undefined}
								className={cn(
									'block rounded-md px-2 py-1 text-muted-foreground hover:bg-muted',
									current === section.id && 'bg-muted font-medium text-foreground'
								)}
							>
								{section.title}
							</a>
						</li>
					))}
				</ul>
			</nav>
			<div className="max-w-2xl min-w-0">
				<h1 className="text-2xl font-semibold">Privacy policy</h1>
				<p className="mt-1 text-sm text-muted-foreground">Last updated: {lastUpdated}</p>
				{sections.map((section) => (
					<section key={section.id} id={section.id} className="mt-8 scroll-mt-4">
						<h2 className="mb-2 text-lg font-medium">{section.title}</h2>
						<div className={bodyClass}>{section.body}</div>
					</section>
				))}
			</div>
			{picker}
		</main>
	);
}
