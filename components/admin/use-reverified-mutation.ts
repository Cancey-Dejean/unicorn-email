'use client';

// Privileged admin actions (issue 65) are refused with `REVERIFY` when the admin last proved it's
// them more than a few minutes ago. This runs the mutation; on `REVERIFY` it shows Clerk's
// "confirm it's you" prompt, then has Convex fetch a fresh token and tries again. Cancelling the
// prompt rejects, like any failed action.
import { useAuth, useReverification } from '@clerk/nextjs';
import { useMutation } from 'convex/react';
import type { FunctionReference } from 'convex/server';
import { ConvexError } from 'convex/values';
import { useRefreshConvexAuth } from '@/components/providers/convex-clerk';
import {
	reverificationLevel,
	reverifyAfterMinutes,
	verifiedRecently
} from '@/convex/lib/reverification';

const isReverify = (error: unknown) =>
	error instanceof ConvexError && (error.data as { code?: string } | null)?.code === 'REVERIFY';

/** Clerk's reverification hint, which `useReverification` answers with its prompt. */
const reverificationHint = {
	clerk_error: {
		type: 'forbidden',
		reason: 'reverification-error',
		metadata: {
			reverification: { level: reverificationLevel, afterMinutes: reverifyAfterMinutes }
		}
	}
} as const;

const fvaOf = (token: string | null) => {
	try {
		const payload = token?.split('.')[1];
		return payload
			? (JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/'))) as { fva?: unknown }).fva
			: undefined;
	} catch {
		return undefined;
	}
};

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** How long to wait for Convex to pick up a fresh token before asking again. */
const tokenWaits = 8;

export function useReverifiedMutation<Mutation extends FunctionReference<'mutation'>>(
	mutation: Mutation
) {
	const run = useMutation(mutation);
	const { getToken } = useAuth();
	const refreshConvexAuth = useRefreshConvexAuth();
	const reverified = useReverification(async (args: Mutation['_args']) => {
		for (let attempt = 0; ; attempt++) {
			try {
				return { done: (await run(args)) as Mutation['_returnType'] };
			} catch (error) {
				if (!isReverify(error)) throw error;
				// Already confirmed with Clerk, but Convex still holds the older token: refresh it.
				const fresh = verifiedRecently(fvaOf(await getToken({ skipCache: attempt === 0 })));
				if (!fresh || attempt >= tokenWaits) return reverificationHint;
				refreshConvexAuth();
				await pause(250 * (attempt + 1));
			}
		}
	});
	return async (args: Mutation['_args']): Promise<Mutation['_returnType']> =>
		(await reverified(args)).done;
}
