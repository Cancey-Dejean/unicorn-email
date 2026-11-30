'use client';

// "For designers" (issue 77, design 29): how to style one component from the slot, what it
// reports and what to write in its place in the static version, then the notes that hold for
// every component.
import { Separator } from '@/components/ui/separator';
import { registry } from '@/lib/interactive/registry';
import { designerNotes, studioDocs, type DocRow } from '@/lib/interactive/studio-docs';

export function ForDesigners({ name }: { name?: string }) {
	const docs = name ? studioDocs[name] : undefined;
	const motion = name ? registry.find((entry) => entry.name === name)?.motion : undefined;
	return (
		<div className="grid gap-4 text-sm">
			{docs ? (
				<>
					<p className="text-muted-foreground">
						Your CSS can’t reach inside a component. Style it from the slot with these custom
						properties and parts.
					</p>
					<div className="grid gap-4">
						<Names title="Custom properties" items={docs.properties} />
						<Names title="Parts" items={docs.parts} />
					</div>
					<pre className="overflow-x-auto rounded-md bg-muted p-3 font-mono text-xs leading-relaxed">
						{docs.css}
					</pre>
					<Names title="Reports" items={docs.events} />
					{motion ? (
						<div className="grid gap-1">
							<h3 className="text-xs font-medium">Motion</h3>
							<p className="text-xs text-muted-foreground">{motion}</p>
						</div>
					) : null}
					<div className="grid gap-1">
						<h3 className="text-xs font-medium">In the static version</h3>
						<p className="text-xs text-muted-foreground">{docs.staticVersion}</p>
					</div>
					<Separator />
				</>
			) : null}
			<dl className="grid gap-2.5">
				{designerNotes.map((note) => (
					<div key={note.label}>
						<dt className="text-xs font-medium">{note.label}</dt>
						<dd className="text-xs text-muted-foreground">{note.text}</dd>
					</div>
				))}
			</dl>
		</div>
	);
}

function Names({ title, items }: { title: string; items: readonly DocRow[] }) {
	return (
		<div className="grid gap-1.5">
			<h3 className="text-xs font-medium">{title}</h3>
			<ul className="grid gap-1">
				{items.map((item) => (
					<li key={item.name} className="text-xs">
						<code className="font-mono">{item.name}</code>
						<span className="text-muted-foreground"> · {item.note}</span>
					</li>
				))}
			</ul>
		</div>
	);
}
