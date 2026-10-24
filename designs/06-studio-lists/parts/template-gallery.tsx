'use client';

// Templates as a thumbnail grid with the name and a "…" menu under each (options 2 and chosen).
import { EllipsisIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { templates } from '@/designs/mock/studio';
import { TemplateThumb } from './template-thumb';

export function TemplateGallery() {
	return (
		<ul className="grid gap-4 p-4 sm:grid-cols-2 lg:p-6 xl:grid-cols-3">
			{templates.map((template) => (
				<li key={template.id}>
					<TemplateThumb template={template} />
					<div className="mt-2 flex items-center gap-2">
						<div className="min-w-0 flex-1">
							<p className="truncate text-sm font-medium">{template.name}</p>
							<p className="text-xs text-muted-foreground">
								Updated {template.updated} · used in {template.usedIn}
							</p>
						</div>
						<DropdownMenu>
							<DropdownMenuTrigger
								render={
									<Button
										variant="ghost"
										size="icon-sm"
										aria-label={`Actions for ${template.name}`}
									/>
								}
							>
								<EllipsisIcon />
							</DropdownMenuTrigger>
							<DropdownMenuContent align="end" className="w-44">
								<DropdownMenuItem>Edit</DropdownMenuItem>
								<DropdownMenuItem>Duplicate</DropdownMenuItem>
								<DropdownMenuItem>Use in a promotion</DropdownMenuItem>
							</DropdownMenuContent>
						</DropdownMenu>
					</div>
				</li>
			))}
		</ul>
	);
}
