// The code for each registry component, by `name@version`: every entry in `../registry` needs
// code here, or the runtime refuses to mount a promotion that uses it.
import { countdown } from './countdown';
import type { ComponentTable } from './mount';

export const components: ComponentTable = {
	'countdown@1.0.0': countdown
};
