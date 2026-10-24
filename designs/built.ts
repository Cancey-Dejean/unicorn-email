// Which designs are rebuilt so far, as `<group>/<option>`. Kept apart from `designs/index.ts`
// so client code can ask without importing every design. Keep the two in step.
export const builtDesigns = [
	'01-overall-direction/option-1',
	'01-overall-direction/option-2',
	'01-overall-direction/option-3',
	'01-overall-direction/chosen'
] as const;

export const isBuilt = (group: string, option: string) =>
	(builtDesigns as readonly string[]).includes(`${group}/${option}`);
