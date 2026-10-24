'use client';

// The one action a publisher or promotion has in its current status. Approve, Reinstate and
// Restore happen at once; Suspend and Take down open the confirmation that asks for a reason.
//
// It is one button whose label changes, so keyboard focus stays on it after the action.
import { Button } from '@/components/ui/button';
import type { AdminState, Subject } from './admin-state';

function actionFor(admin: AdminState, subject: Subject) {
	if (subject.kind === 'publisher') {
		const publisher = subject.publisher;
		if (publisher.status === 'pending')
			return { label: 'Approve', primary: true, run: () => admin.approve(publisher) };
		if (publisher.status === 'approved')
			return {
				label: 'Suspend',
				run: () => admin.askToConfirm({ kind: 'suspend', publisher })
			};
		return { label: 'Reinstate', run: () => admin.reinstate(publisher) };
	}
	const promotion = subject.promotion;
	if (promotion.status === 'live')
		return { label: 'Take down', run: () => admin.askToConfirm({ kind: 'remove', promotion }) };
	return { label: 'Restore', run: () => admin.restore(promotion) };
}

export function SubjectAction({
	admin,
	subject,
	size = 'sm'
}: {
	admin: AdminState;
	subject: Subject;
	size?: React.ComponentProps<typeof Button>['size'];
}) {
	const action = actionFor(admin, subject);
	return (
		<Button size={size} variant={action.primary ? 'default' : 'outline'} onClick={action.run}>
			{action.label}
		</Button>
	);
}
