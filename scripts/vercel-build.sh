#!/bin/sh
# Vercel's build command (vercel.json, issue 59).
#
# With CONVEX_DEPLOY_KEY set, as production will have, it deploys the Convex functions and
# builds the app against that deployment (`convex deploy` sets NEXT_PUBLIC_CONVEX_URL for the
# build).
#
# Without one, as while the app runs on the development Convex deployment and Clerk instance
# before production exists, it only builds the app, against the NEXT_PUBLIC_CONVEX_URL set in
# Vercel. Functions reach that deployment the usual way (`bunx convex dev`), never from a
# Vercel build.
set -e

if [ -n "$CONVEX_DEPLOY_KEY" ]; then
	exec bunx convex deploy --cmd 'bun run build'
fi

if [ -z "$NEXT_PUBLIC_CONVEX_URL" ]; then
	echo 'Set CONVEX_DEPLOY_KEY (production) or NEXT_PUBLIC_CONVEX_URL (a development deployment).' >&2
	exit 1
fi
echo "No CONVEX_DEPLOY_KEY: building against $NEXT_PUBLIC_CONVEX_URL without deploying functions."
exec bun run build
