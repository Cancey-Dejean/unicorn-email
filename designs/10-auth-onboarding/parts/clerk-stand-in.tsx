'use client';

// Stands in for Clerk's prebuilt <SignIn /> and <SignUp />. Clerk's card is 25rem wide at most
// and shrinks with its container, so this box does the same: whatever holds it must allow a
// full-width child and add its own side padding on phones. The fields here are not real.
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { stepHeading, type AuthFlow } from './auth-flow';

export function ClerkStandIn({ flow, className }: { flow: AuthFlow; className?: string }) {
	const signUp = flow.stage === 'sign-up';
	return (
		<div
			data-slot="clerk-stand-in"
			className={cn(
				'w-full max-w-[25rem] rounded-xl border bg-card text-card-foreground',
				className
			)}
		>
			<div className="grid gap-6 p-6 sm:p-8">
				<div className="grid gap-1 text-center">
					<h1 {...stepHeading} className="text-lg font-semibold outline-none">
						{signUp ? 'Create your account' : 'Sign in to Unicorn Email'}
					</h1>
					<p className="text-sm text-muted-foreground">
						{signUp ? 'It takes less than a minute.' : 'Welcome back.'}
					</p>
				</div>
				<Button variant="outline" onClick={() => flow.signedIn()}>
					Continue with Google
				</Button>
				<div className="flex items-center gap-3 text-xs text-muted-foreground">
					<span className="h-px flex-1 bg-border" />
					or
					<span className="h-px flex-1 bg-border" />
				</div>
				<form
					className="grid gap-4"
					onSubmit={(event) => {
						event.preventDefault();
						flow.signedIn();
					}}
				>
					<div className="grid gap-2">
						<Label htmlFor="email">Email address</Label>
						<Input id="email" type="email" autoComplete="email" />
					</div>
					{signUp ? (
						<div className="grid gap-2">
							<Label htmlFor="password">Password</Label>
							<Input id="password" type="password" autoComplete="new-password" />
						</div>
					) : null}
					<Button type="submit">Continue</Button>
				</form>
			</div>
			<div className="grid gap-2 border-t bg-muted/50 p-4 text-center text-sm">
				<p className="text-muted-foreground">
					{signUp ? 'Already have an account?' : 'New to Unicorn Email?'}{' '}
					<button
						type="button"
						className="font-medium text-foreground underline-offset-4 hover:underline"
						onClick={() => flow.setStage(signUp ? 'sign-in' : 'sign-up')}
					>
						{signUp ? 'Sign in' : 'Sign up'}
					</button>
				</p>
				<p className="text-xs text-muted-foreground">Secured by Clerk</p>
			</div>
		</div>
	);
}
