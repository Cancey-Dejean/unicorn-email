import type { Metadata } from 'next';
import Link from 'next/link';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { PolicyContents } from '@/components/privacy/policy-contents';
import { lastUpdated, sections } from '@/components/privacy/policy-sections';

export const metadata: Metadata = {
	title: 'Privacy policy · Unicorn Email',
	description: 'What Unicorn Email holds about you, why, who can see it, and your choices.'
};

// Open to everyone (design 14, option 2), with the contents beside the text.
export default function PrivacyPage() {
	return (
		<main className="mx-auto grid w-full max-w-5xl gap-8 px-4 py-10 lg:grid-cols-[14rem_1fr]">
			<PolicyContents sections={sections} />
			<div className="max-w-2xl min-w-0">
				<Link href="/" className="text-sm text-muted-foreground underline-offset-2 hover:underline">
					Unicorn Email
				</Link>
				<h1 className="mt-2 text-2xl font-semibold">Privacy policy</h1>
				<p className="mt-1 text-sm text-muted-foreground">Last updated: {lastUpdated}</p>
				{/* Comes out once the blanks are filled in and it has had legal review (issue 193). */}
				<Alert className="mt-6">
					<AlertTitle>Draft</AlertTitle>
					<AlertDescription>
						This policy is still being reviewed and isn’t in force yet. Marked details are still to
						be filled in.
					</AlertDescription>
				</Alert>
				{sections.map((section) => (
					<section key={section.id} id={section.id} className="mt-8 scroll-mt-4">
						<h2 className="mb-2 text-lg font-medium">{section.title}</h2>
						<div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
							{section.body}
						</div>
					</section>
				))}
			</div>
		</main>
	);
}
