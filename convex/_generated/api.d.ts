/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as account from "../account.js";
import type * as activity from "../activity.js";
import type * as admin from "../admin.js";
import type * as analytics from "../analytics.js";
import type * as appeals from "../appeals.js";
import type * as assets from "../assets.js";
import type * as brands from "../brands.js";
import type * as campaigns from "../campaigns.js";
import type * as checks from "../checks.js";
import type * as crons from "../crons.js";
import type * as deliveries from "../deliveries.js";
import type * as fanout from "../fanout.js";
import type * as featureFlags from "../featureFlags.js";
import type * as http from "../http.js";
import type * as inbox from "../inbox.js";
import type * as labels from "../labels.js";
import type * as lib_activity from "../lib/activity.js";
import type * as lib_adminReasons from "../lib/adminReasons.js";
import type * as lib_analytics from "../lib/analytics.js";
import type * as lib_appealDecisions from "../lib/appealDecisions.js";
import type * as lib_appeals from "../lib/appeals.js";
import type * as lib_assets from "../lib/assets.js";
import type * as lib_auditGroups from "../lib/auditGroups.js";
import type * as lib_auth from "../lib/auth.js";
import type * as lib_checks from "../lib/checks.js";
import type * as lib_clerk from "../lib/clerk.js";
import type * as lib_clerkSessions from "../lib/clerkSessions.js";
import type * as lib_contentLinkWindow from "../lib/contentLinkWindow.js";
import type * as lib_contentLinks from "../lib/contentLinks.js";
import type * as lib_contentOrigin from "../lib/contentOrigin.js";
import type * as lib_followers from "../lib/followers.js";
import type * as lib_inboxCounts from "../lib/inboxCounts.js";
import type * as lib_interactive_manifest from "../lib/interactive/manifest.js";
import type * as lib_interactive_prepare from "../lib/interactive/prepare.js";
import type * as lib_interactive_props from "../lib/interactive/props.js";
import type * as lib_interactive_publishChecks from "../lib/interactive/publishChecks.js";
import type * as lib_interactiveLinks from "../lib/interactiveLinks.js";
import type * as lib_months from "../lib/months.js";
import type * as lib_notifications from "../lib/notifications.js";
import type * as lib_organize from "../lib/organize.js";
import type * as lib_planUsage from "../lib/planUsage.js";
import type * as lib_plans from "../lib/plans.js";
import type * as lib_promotionDocument from "../lib/promotionDocument.js";
import type * as lib_promotionStats from "../lib/promotionStats.js";
import type * as lib_publisherApplication from "../lib/publisherApplication.js";
import type * as lib_rateLimits from "../lib/rateLimits.js";
import type * as lib_redact from "../lib/redact.js";
import type * as lib_reportCases from "../lib/reportCases.js";
import type * as lib_reportRouting from "../lib/reportRouting.js";
import type * as lib_reverification from "../lib/reverification.js";
import type * as lib_sanitize_css from "../lib/sanitize/css.js";
import type * as lib_sanitize_html from "../lib/sanitize/html.js";
import type * as lib_sanitize_index from "../lib/sanitize/index.js";
import type * as lib_sanitize_policy from "../lib/sanitize/policy.js";
import type * as lib_sanitize_removal from "../lib/sanitize/removal.js";
import type * as lib_sanitize_urls from "../lib/sanitize/urls.js";
import type * as lib_seedData from "../lib/seedData.js";
import type * as lib_series from "../lib/series.js";
import type * as lib_seriesIssues from "../lib/seriesIssues.js";
import type * as lib_sha256 from "../lib/sha256.js";
import type * as lib_starters from "../lib/starters.js";
import type * as lib_subjectTests from "../lib/subjectTests.js";
import type * as lib_subjects from "../lib/subjects.js";
import type * as lib_tailwind_index from "../lib/tailwind/index.js";
import type * as lib_team from "../lib/team.js";
import type * as lib_templateLimits from "../lib/templateLimits.js";
import type * as lib_topicCounts from "../lib/topicCounts.js";
import type * as lib_topics from "../lib/topics.js";
import type * as lib_updates from "../lib/updates.js";
import type * as lib_userSearch from "../lib/userSearch.js";
import type * as lib_verification from "../lib/verification.js";
import type * as loadTest from "../loadTest.js";
import type * as memberships from "../memberships.js";
import type * as moderation from "../moderation.js";
import type * as moderationEmails from "../moderationEmails.js";
import type * as notificationSender from "../notificationSender.js";
import type * as notifications from "../notifications.js";
import type * as planEmails from "../planEmails.js";
import type * as plans from "../plans.js";
import type * as promotions from "../promotions.js";
import type * as publishers from "../publishers.js";
import type * as retention from "../retention.js";
import type * as seed from "../seed.js";
import type * as series from "../series.js";
import type * as seriesEmails from "../seriesEmails.js";
import type * as snippets from "../snippets.js";
import type * as studio from "../studio.js";
import type * as subscriptions from "../subscriptions.js";
import type * as tailwind from "../tailwind.js";
import type * as team from "../team.js";
import type * as teamEmails from "../teamEmails.js";
import type * as templates from "../templates.js";
import type * as testFollowers from "../testFollowers.js";
import type * as topics from "../topics.js";
import type * as users from "../users.js";
import type * as verification from "../verification.js";
import type * as views from "../views.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  account: typeof account;
  activity: typeof activity;
  admin: typeof admin;
  analytics: typeof analytics;
  appeals: typeof appeals;
  assets: typeof assets;
  brands: typeof brands;
  campaigns: typeof campaigns;
  checks: typeof checks;
  crons: typeof crons;
  deliveries: typeof deliveries;
  fanout: typeof fanout;
  featureFlags: typeof featureFlags;
  http: typeof http;
  inbox: typeof inbox;
  labels: typeof labels;
  "lib/activity": typeof lib_activity;
  "lib/adminReasons": typeof lib_adminReasons;
  "lib/analytics": typeof lib_analytics;
  "lib/appealDecisions": typeof lib_appealDecisions;
  "lib/appeals": typeof lib_appeals;
  "lib/assets": typeof lib_assets;
  "lib/auditGroups": typeof lib_auditGroups;
  "lib/auth": typeof lib_auth;
  "lib/checks": typeof lib_checks;
  "lib/clerk": typeof lib_clerk;
  "lib/clerkSessions": typeof lib_clerkSessions;
  "lib/contentLinkWindow": typeof lib_contentLinkWindow;
  "lib/contentLinks": typeof lib_contentLinks;
  "lib/contentOrigin": typeof lib_contentOrigin;
  "lib/followers": typeof lib_followers;
  "lib/inboxCounts": typeof lib_inboxCounts;
  "lib/interactive/manifest": typeof lib_interactive_manifest;
  "lib/interactive/prepare": typeof lib_interactive_prepare;
  "lib/interactive/props": typeof lib_interactive_props;
  "lib/interactive/publishChecks": typeof lib_interactive_publishChecks;
  "lib/interactiveLinks": typeof lib_interactiveLinks;
  "lib/months": typeof lib_months;
  "lib/notifications": typeof lib_notifications;
  "lib/organize": typeof lib_organize;
  "lib/planUsage": typeof lib_planUsage;
  "lib/plans": typeof lib_plans;
  "lib/promotionDocument": typeof lib_promotionDocument;
  "lib/promotionStats": typeof lib_promotionStats;
  "lib/publisherApplication": typeof lib_publisherApplication;
  "lib/rateLimits": typeof lib_rateLimits;
  "lib/redact": typeof lib_redact;
  "lib/reportCases": typeof lib_reportCases;
  "lib/reportRouting": typeof lib_reportRouting;
  "lib/reverification": typeof lib_reverification;
  "lib/sanitize/css": typeof lib_sanitize_css;
  "lib/sanitize/html": typeof lib_sanitize_html;
  "lib/sanitize/index": typeof lib_sanitize_index;
  "lib/sanitize/policy": typeof lib_sanitize_policy;
  "lib/sanitize/removal": typeof lib_sanitize_removal;
  "lib/sanitize/urls": typeof lib_sanitize_urls;
  "lib/seedData": typeof lib_seedData;
  "lib/series": typeof lib_series;
  "lib/seriesIssues": typeof lib_seriesIssues;
  "lib/sha256": typeof lib_sha256;
  "lib/starters": typeof lib_starters;
  "lib/subjectTests": typeof lib_subjectTests;
  "lib/subjects": typeof lib_subjects;
  "lib/tailwind/index": typeof lib_tailwind_index;
  "lib/team": typeof lib_team;
  "lib/templateLimits": typeof lib_templateLimits;
  "lib/topicCounts": typeof lib_topicCounts;
  "lib/topics": typeof lib_topics;
  "lib/updates": typeof lib_updates;
  "lib/userSearch": typeof lib_userSearch;
  "lib/verification": typeof lib_verification;
  loadTest: typeof loadTest;
  memberships: typeof memberships;
  moderation: typeof moderation;
  moderationEmails: typeof moderationEmails;
  notificationSender: typeof notificationSender;
  notifications: typeof notifications;
  planEmails: typeof planEmails;
  plans: typeof plans;
  promotions: typeof promotions;
  publishers: typeof publishers;
  retention: typeof retention;
  seed: typeof seed;
  series: typeof series;
  seriesEmails: typeof seriesEmails;
  snippets: typeof snippets;
  studio: typeof studio;
  subscriptions: typeof subscriptions;
  tailwind: typeof tailwind;
  team: typeof team;
  teamEmails: typeof teamEmails;
  templates: typeof templates;
  testFollowers: typeof testFollowers;
  topics: typeof topics;
  users: typeof users;
  verification: typeof verification;
  views: typeof views;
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

export declare const components: {
  resend: import("@convex-dev/resend/_generated/component.js").ComponentApi<"resend">;
};
