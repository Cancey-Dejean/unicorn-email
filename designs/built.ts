// Which designs are rebuilt so far, as `<group>/<option>`. Kept apart from `designs/index.ts`
// so client code can ask without importing every design. Keep the two in step.
export const builtDesigns = [
	'01-overall-direction/option-1',
	'01-overall-direction/option-2',
	'01-overall-direction/option-3',
	'01-overall-direction/chosen',
	'02-inbox/option-1',
	'02-inbox/option-2',
	'02-inbox/option-3',
	'03-reader/option-1',
	'03-reader/option-2',
	'03-reader/option-3',
	'04-search-subscriptions/option-1',
	'04-search-subscriptions/option-2',
	'04-search-subscriptions/option-3',
	'05-inbox-states/option-1',
	'05-inbox-states/option-2',
	'05-inbox-states/option-3',
	'05-inbox-states/chosen',
	'06-studio-lists/option-1',
	'06-studio-lists/option-2',
	'06-studio-lists/option-3',
	'06-studio-lists/chosen',
	'07-studio-editor/option-1',
	'07-studio-editor/option-2',
	'07-studio-editor/option-3',
	'07-studio-editor/option-4',
	'08-studio-publish/option-1',
	'08-studio-publish/option-2',
	'08-studio-publish/option-3',
	'09-admin/option-1',
	'09-admin/option-2',
	'09-admin/option-3',
	'10-auth-onboarding/option-1',
	'10-auth-onboarding/option-2',
	'10-auth-onboarding/option-3',
	'11-studio-assets/option-1',
	'11-studio-assets/option-2',
	'11-studio-assets/option-3'
] as const;

export const isBuilt = (group: string, option: string) =>
	(builtDesigns as readonly string[]).includes(`${group}/${option}`);
