'use client';

// 14 Privacy policy · Option 1: One plain document
//
// A single reading column: the title, the date, a short list of what's inside, then every section
// open. Sign-up says in one line that signing up accepts it, with no checkbox.
//
// Mobbin references (researched through the Mobbin MCP):
// - Product Hunt — https://mobbin.com/screens/c319e421-72e6-4a45-aedd-c78bf386d44a
//   Taken: the title and date at the top, then a list of what the policy covers.
// - Perplexity — https://mobbin.com/screens/b6a26aec-5adf-420b-8147-0680c9a31e47
//   Taken: one narrow column of plain headings and short paragraphs.
// - Dropbox Dash — https://mobbin.com/screens/1395a5fa-546e-4eae-acec-152c9866722e
//   Taken: a line above the sign-up button, linking the policy, with no checkbox.
import {
	lastUpdated,
	bodyClass,
	PolicyLink,
	sections,
	SignUpCard,
	usePolicyView
} from './parts/policy';

export default function OnePlainDocument() {
	const { view, picker } = usePolicyView();
	if (view === 'sign-up') {
		return (
			<>
				<SignUpCard
					above={
						<p className="text-xs text-muted-foreground">
							By continuing, you agree that we handle your data as our <PolicyLink /> says.
						</p>
					}
				/>
				{picker}
			</>
		);
	}
	return (
		<main className="mx-auto w-full max-w-2xl px-4 py-10">
			<h1 className="text-2xl font-semibold">Privacy policy</h1>
			<p className="mt-1 text-sm text-muted-foreground">Last updated: {lastUpdated}</p>
			<nav aria-label="On this page" className="mt-6">
				<ul className="list-disc space-y-1 pl-5 text-sm">
					{sections.map((section) => (
						<li key={section.id}>
							<a href={`#${section.id}`} className="underline-offset-2 hover:underline">
								{section.title}
							</a>
						</li>
					))}
				</ul>
			</nav>
			{sections.map((section) => (
				<section key={section.id} id={section.id} className="mt-8 scroll-mt-4">
					<h2 className="mb-2 text-lg font-medium">{section.title}</h2>
					<div className={bodyClass}>{section.body}</div>
				</section>
			))}
			{picker}
		</main>
	);
}
