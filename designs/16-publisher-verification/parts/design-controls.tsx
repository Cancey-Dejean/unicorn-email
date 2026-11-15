// The design's own controls (whose view, and where the request stands), kept in a small panel
// over the corner so they don't crowd the screen being reviewed. Not part of the design.
export function DesignControls({ children }: { children: React.ReactNode }) {
	return (
		<fieldset
			aria-label="Design controls"
			className="fixed end-4 bottom-16 z-40 flex max-w-[calc(100vw-2rem)] flex-wrap items-center justify-end gap-2 rounded-lg border bg-background p-2 shadow-md [&>*]:m-0"
		>
			{children}
		</fieldset>
	);
}
