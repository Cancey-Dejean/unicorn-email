'use client';

// Privileged admin actions (issue 65) are refused with `REVERIFY` when the admin hasn't confirmed
// it's them in this session for a few minutes. This runs the mutation; on `REVERIFY` it asks the
// server to check with Clerk (`admin.reverify`) and tries again. When Clerk says it's been too
// long, Clerk's "confirm it's you" prompt opens, and the whole thing runs again once it's done.
// Cancelling the prompt rejects, like any failed action.
import { useReverification } from '@clerk/nextjs';
import { useAction, useMutation } from 'convex/react';
import type { FunctionReference } from 'convex/server';
import { ConvexError } from 'convex/values';
import { api } from '@/convex/_generated/api';
import { reverificationLevel, reverifyAfterMinutes } from '@/convex/lib/reverification';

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

export function useReverifiedMutation<Mutation extends FunctionReference<'mutation'>>(
	mutation: Mutation
) {
	const run = useMutation(mutation);
	const reverify = useAction(api.admin.reverify);
	const reverified = useReverification(async (args: Mutation['_args']) => {
		try {
			return { done: (await run(args)) as Mutation['_returnType'] };
		} catch (error) {
			if (!isReverify(error)) throw error;
		}
		const { verified } = await reverify({});
		if (!verified) return reverificationHint;
		return { done: (await run(args)) as Mutation['_returnType'] };
	});
	return async (args: Mutation['_args']): Promise<Mutation['_returnType']> =>
		(await reverified(args)).done;
}
