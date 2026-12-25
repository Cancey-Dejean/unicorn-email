// The same story in every option: The Autumn Table went out on October 10 with a mistake, the
// brand has corrected it in the editor, and today is October 12, 2026.
import { promotions, type Promotion } from '@/designs/mock/data';

/** As corrected in the editor. */
export const corrected = promotions.autumnTable;

/** As followers got it: sixteen new pieces where there are six. */
export const asSent: Promotion = {
	...corrected,
	html: corrected.html.replace('Six new pieces', 'Sixteen new pieces')
};

export const sentOn = 'Oct 10';
export const updatedOn = 'Oct 12';
export const audience = '18,400';

export type View = 'editor' | 'promotions' | 'reader' | 'held';
export const views: { value: View; label: string }[] = [
	{ value: 'editor', label: 'Editor' },
	{ value: 'promotions', label: 'Promotions' },
	{ value: 'reader', label: 'Reader' },
	{ value: 'held', label: 'Not verified' }
];
