// The code for each registry component, by `name@version`: every entry in `../registry` needs
// code here, or the runtime refuses to mount a promotion that uses it.
import { accordion } from './accordion';
import { carousel } from './carousel';
import { countdown } from './countdown';
import type { ComponentTable } from './mount';
import { quiz } from './quiz';
import { tabs } from './tabs';

export const components: ComponentTable = {
	'countdown@1.0.0': countdown,
	'carousel@1.0.0': carousel,
	'accordion@1.0.0': accordion,
	'tabs@1.0.0': tabs,
	'quiz@1.0.0': quiz
};
