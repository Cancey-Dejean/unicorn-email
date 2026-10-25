// css-tree's parser, walker and generator on their own. The package's main entry also loads
// the lexer's syntax data through Node's `module`, which neither the Convex runtime nor the
// browser has; these three entries don't.
declare module 'css-tree/parser' {
	import { parse } from 'css-tree';
	export default parse;
}
declare module 'css-tree/walker' {
	import { walk } from 'css-tree';
	export default walk;
}
declare module 'css-tree/generator' {
	import { generate } from 'css-tree';
	export default generate;
}
