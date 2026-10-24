import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { revisions, type Editor } from './editor-state';

export function History({ editor }: { editor: Editor }) {
	return (
		<>
			<ol className="space-y-1">
				{revisions.map((revision, index) => (
					<li
						key={revision.id}
						className={cn(
							'flex items-center gap-3 rounded-lg p-2 text-sm',
							revision.id === editor.revisionId && 'bg-accent'
						)}
					>
						<div className="min-w-0 flex-1">
							<p className="truncate font-medium">{revision.note}</p>
							<p className="text-xs text-muted-foreground">
								{revision.when} · {revision.who}
							</p>
						</div>
						{index === 0 ? (
							<span className="text-xs text-muted-foreground">Current</span>
						) : (
							<>
								<Button variant="ghost" size="sm">
									Preview
								</Button>
								<Button variant="outline" size="sm">
									Restore
								</Button>
							</>
						)}
					</li>
				))}
			</ol>
			<p className="mt-3 text-xs text-muted-foreground">
				Restoring makes a new revision, so nothing is ever lost.
			</p>
		</>
	);
}
