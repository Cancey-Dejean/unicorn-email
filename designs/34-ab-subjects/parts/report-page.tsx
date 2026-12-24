/** The promotion's report (19) with the subject test on it. */
import { ArrowLeftIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { StudioShell } from '@/designs/06-studio-lists/parts/studio-shell';
import { PrivacyNote } from '@/designs/19-analytics/parts/privacy-note';
import { promotion } from './subjects';

export function ReportPage({ when, children }: { when: string; children: React.ReactNode }) {
	return (
		<StudioShell title="Report">
			<div className="mx-auto grid max-w-3xl grid-cols-1 gap-6 p-4 pb-32 md:p-6 md:pb-32">
				<Button variant="ghost" size="sm" className="justify-self-start">
					<ArrowLeftIcon className="rtl:rotate-180" />
					Promotions
				</Button>
				<header>
					<h1 className="text-xl font-semibold text-pretty">{promotion.title}</h1>
					<p className="text-sm text-muted-foreground">{when}</p>
				</header>
				{children}
				<PrivacyNote />
			</div>
		</StudioShell>
	);
}

export function Facts({ facts }: { facts: { label: string; value: string }[] }) {
	return (
		<dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
			{facts.map((fact) => (
				<div key={fact.label} className="rounded-lg border p-4">
					<dt className="text-xs text-muted-foreground">{fact.label}</dt>
					<dd className="mt-1 text-2xl font-semibold tabular-nums">{fact.value}</dd>
				</div>
			))}
		</dl>
	);
}
