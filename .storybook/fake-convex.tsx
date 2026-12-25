// A Convex client that answers from fixed values, for stories of components that ask the server.
// Mutations and actions do nothing but log and return their answer, or are refused with it when it's
// an error.
import { ConvexProviderWithAuth, type ConvexReactClient } from 'convex/react';
import { getFunctionName, type FunctionReference } from 'convex/server';

/** Shows what would have been sent, in the browser's console. */
const log = (fn: AnyFunction, args: unknown) => {
	console.info(getFunctionName(fn), JSON.stringify(args));
};

type AnyFunction = FunctionReference<'query' | 'mutation' | 'action'>;

const auth = (isAuthenticated: boolean) => ({
	isLoading: false,
	isAuthenticated,
	fetchAccessToken: async () => null
});
const signedOut = auth(false);
const signedInAuth = auth(true);
const useSignedOut = () => signedOut;
const useSignedIn = () => signedInAuth;

/**
 * `answers` by function name, such as `topics:ofBrand`. A query without one keeps loading.
 * Signed out unless `signedIn`, so what needs an account is left out.
 */
export function FakeConvex({
	answers,
	signedIn = false,
	children
}: {
	answers: Record<string, unknown>;
	signedIn?: boolean;
	children: React.ReactNode;
}) {
	const ask = async (fn: AnyFunction, args: unknown) => {
		const answer = answers[getFunctionName(fn)];
		log(fn, args);
		if (answer instanceof Error) throw answer;
		return answer ?? null;
	};
	const client = {
		watchQuery: (query: AnyFunction) => ({
			onUpdate: () => () => {},
			localQueryResult: () => answers[getFunctionName(query)],
			journal: () => undefined
		}),
		mutation: ask,
		action: ask,
		setAuth: (_token: unknown, onChange: (isAuthenticated: boolean) => void) => onChange(signedIn),
		clearAuth: () => {}
	} as unknown as ConvexReactClient;
	return (
		<ConvexProviderWithAuth client={client} useAuth={signedIn ? useSignedIn : useSignedOut}>
			{children}
		</ConvexProviderWithAuth>
	);
}
