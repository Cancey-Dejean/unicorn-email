import { cn } from '@/lib/utils';

export function Brand({ className }: { className?: string }) {
	return (
		<span className={cn('flex items-center gap-2 font-semibold', className)}>
			<span className="grid size-7 place-items-center rounded-lg bg-primary text-sm font-bold text-primary-foreground">
				U
			</span>
			Unicorn Email
		</span>
	);
}
