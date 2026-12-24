// A Convex client that answers from fixed values, for stories of components that ask the server.
// Mutations and actions do nothing but log, or are refused with an error given as their answer.
import { ConvexProviderWithAuth, type ConvexReactClient } from 'convex/react';
import { getFunctionName, type FunctionReference } from 'convex/server';

/** Shows what would have been sent, in the browser's console. */
const log = (fn: AnyFunction, args: unknown) => {
	console.info(getFunctionName(fn), JSON.stringify(args));
};

type AnyFunction = FunctionReference<'query' | 'mutation' | 'action'>;

/** Signed out, for components that ask; what needs an account is left out. */
const signedOut = {
	isLoading: false,
	isAuthenticated: false,
	fetchAccessToken: async () => null
};
const useSignedOut = () => signedOut;

/** `answers` by function name, such as `topics:ofBrand`. A query without one keeps loading. */
export function FakeConvex({
	answers,
	children
}: {
	answers: Record<string, unknown>;
	children: React.ReactNode;
}) {
	const ask = async (fn: AnyFunction, args: unknown) => {
		const answer = answers[getFunctionName(fn)];
		log(fn, args);
		if (answer instanceof Error) throw answer;
		return null;
	};
	const client = {
		watchQuery: (query: AnyFunction) => ({
			onUpdate: () => () => {},
			localQueryResult: () => answers[getFunctionName(query)],
			journal: () => undefined
		}),
		mutation: ask,
		action: ask,
		setAuth: () => {},
		clearAuth: () => {}
	} as unknown as ConvexReactClient;
	return (
		<ConvexProviderWithAuth client={client} useAuth={useSignedOut}>
			{children}
		</ConvexProviderWithAuth>
	);
}
