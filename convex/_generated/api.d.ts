/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as deliveries from "../deliveries.js";
import type * as http from "../http.js";
import type * as inbox from "../inbox.js";
import type * as lib_auth from "../lib/auth.js";
import type * as lib_clerk from "../lib/clerk.js";
import type * as lib_sanitize_css from "../lib/sanitize/css.js";
import type * as lib_sanitize_html from "../lib/sanitize/html.js";
import type * as lib_sanitize_index from "../lib/sanitize/index.js";
import type * as lib_sanitize_policy from "../lib/sanitize/policy.js";
import type * as lib_sanitize_removal from "../lib/sanitize/removal.js";
import type * as lib_sanitize_urls from "../lib/sanitize/urls.js";
import type * as lib_seedData from "../lib/seedData.js";
import type * as lib_templateLimits from "../lib/templateLimits.js";
import type * as memberships from "../memberships.js";
import type * as promotions from "../promotions.js";
import type * as seed from "../seed.js";
import type * as studio from "../studio.js";
import type * as subscriptions from "../subscriptions.js";
import type * as templates from "../templates.js";
import type * as users from "../users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  deliveries: typeof deliveries;
  http: typeof http;
  inbox: typeof inbox;
  "lib/auth": typeof lib_auth;
  "lib/clerk": typeof lib_clerk;
  "lib/sanitize/css": typeof lib_sanitize_css;
  "lib/sanitize/html": typeof lib_sanitize_html;
  "lib/sanitize/index": typeof lib_sanitize_index;
  "lib/sanitize/policy": typeof lib_sanitize_policy;
  "lib/sanitize/removal": typeof lib_sanitize_removal;
  "lib/sanitize/urls": typeof lib_sanitize_urls;
  "lib/seedData": typeof lib_seedData;
  "lib/templateLimits": typeof lib_templateLimits;
  memberships: typeof memberships;
  promotions: typeof promotions;
  seed: typeof seed;
  studio: typeof studio;
  subscriptions: typeof subscriptions;
  templates: typeof templates;
  users: typeof users;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
