/** Shown in place of Clerk's card until the keys are set. */
export function NotConfigured() {
	return (
		<p className="max-w-sm text-center text-sm text-muted-foreground">
			Sign-in is not configured. Copy <code>.env.example</code> to <code>.env.local</code> and fill
			it in.
		</p>
	);
}
