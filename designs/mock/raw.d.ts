// The sample promotions are imported as text with `?raw`. Bundler support for it comes with
// the design prototype rebuild (issue 112, step 2).
declare module '*?raw' {
	const source: string;
	export default source;
}
