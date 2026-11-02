'use client';

// The two ways to use Unicorn Email, as a pair of toggle buttons. Rows stack; cards sit side by side.
import { InboxIcon, SendIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { personas, type AuthFlow } from './auth-flow';

const icons = { subscriber: InboxIcon, publisher: SendIcon };

export function PersonaChoice({
	flow,
	layout = 'rows'
}: {
	flow: AuthFlow;
	layout?: 'rows' | 'cards';
}) {
	return (
		<fieldset
			aria-label="How you will use Unicorn Email"
			className={cn('grid min-w-0 gap-3', layout === 'cards' && 'sm:grid-cols-2')}
		>
			{personas.map((persona) => {
				const Icon = icons[persona.value];
				return (
					<button
						key={persona.value}
						type="button"
						aria-pressed={flow.persona === persona.value}
						className={cn(
							'flex gap-3 rounded-xl border p-4 text-start outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:border-primary aria-pressed:ring-1 aria-pressed:ring-primary',
							layout === 'cards' && 'sm:flex-col sm:p-5'
						)}
						onClick={() => flow.choose(persona.value)}
					>
						<Icon className="mt-0.5 size-5 shrink-0" />
						<span className="grid gap-1">
							<span className="font-medium">{persona.title}</span>
							<span className="text-sm text-muted-foreground">{persona.description}</span>
						</span>
					</button>
				);
			})}
		</fieldset>
	);
}
