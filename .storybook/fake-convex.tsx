// A Convex client that answers from fixed values, for stories of components that ask the server.
// Mutations and actions do nothing but log.
import { ConvexProvider, type ConvexReactClient } from 'convex/react';
import { getFunctionName, type FunctionReference } from 'convex/server';

/** Shows what would have been sent, in the browser's console. */
const log = (fn: AnyFunction, args: unknown) => {
	console.info(getFunctionName(fn), JSON.stringify(args));
	return null;
};

type AnyFunction = FunctionReference<'query' | 'mutation' | 'action'>;

/** `answers` by function name, such as `topics:ofBrand`. A query without one keeps loading. */
export function FakeConvex({
	answers,
	children
}: {
	answers: Record<string, unknown>;
	children: React.ReactNode;
}) {
	const client = {
		watchQuery: (query: AnyFunction) => ({
			onUpdate: () => () => {},
			localQueryResult: () => answers[getFunctionName(query)],
			journal: () => undefined
		}),
		mutation: async (fn: AnyFunction, args: unknown) => log(fn, args),
		action: async (fn: AnyFunction, args: unknown) => log(fn, args)
	} as unknown as ConvexReactClient;
	return <ConvexProvider client={client}>{children}</ConvexProvider>;
}
