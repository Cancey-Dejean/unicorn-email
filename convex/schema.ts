import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';

export const publisherStatus = v.union(
	v.literal('pending'),
	v.literal('approved'),
	v.literal('suspended')
);

/**
 * Switches an operator flips on a deployment without a deploy, with
 * `bunx convex run featureFlags:set '{"name": …, "enabled": …}'`. A flag with no row is off.
 * `contentOrigin` (issue 62): readers' frames load published promotions from the content origin
 * instead of rendering them in place.
 */
export const featureFlagName = v.union(
	v.literal('contentOrigin'),
	// Interactive promotions (ADR-004), off by default. Off, the third origin serves nothing.
	v.literal('interactivePromotions'),
	// Plans and their limits (issue 78). Off, nothing is limited and the studio has no Plan page.
	v.literal('plans')
);

/** A publisher's plan and what it limits (issue 78), as in `convex/lib/plans.ts`. */
export const planId = v.union(v.literal('starter'), v.literal('studio'), v.literal('brand'));
export const planKind = v.union(v.literal('followers'), v.literal('sends'), v.literal('seats'));

/** What a `PLAN_LIMIT` refusal carries: `PlanLimit` in `convex/lib/plans.ts`. */
export const planLimit = v.object({
	code: v.literal('PLAN_LIMIT'),
	kind: planKind,
	plan: planId,
	limit: v.number(),
	used: v.number(),
	month: v.optional(v.number())
});

/** A member's role (issue 69). `publisher_admin` runs the team; see `managerRoles`. */
export const membershipRole = v.union(
	v.literal('owner'),
	v.literal('publisher_admin'),
	/** Answers readers' reports about the brand, and designs (design 38). */
	v.literal('moderator'),
	v.literal('designer')
);

/** The roles an invite can give: never owner. */
export const invitableRole = v.union(
	v.literal('publisher_admin'),
	v.literal('moderator'),
	v.literal('designer')
);

/** Where an invite is (issue 69): `waiting` for the invitee, then one of the others. */
export const inviteStatus = v.union(
	v.literal('waiting'),
	v.literal('accepted'),
	v.literal('declined'),
	v.literal('withdrawn')
);

/** What happened to a publisher's team, for its team log (issue 69). */
export const teamAction = v.union(
	v.literal('invited'),
	v.literal('invite.withdrawn'),
	v.literal('joined'),
	v.literal('declined'),
	v.literal('role.changed'),
	v.literal('removed')
);

export const auditAction = v.union(
	v.literal('publisher.approved'),
	v.literal('publisher.suspended'),
	v.literal('publisher.declined'),
	v.literal('publisher.reinstated'),
	v.literal('promotion.removed'),
	v.literal('promotion.restored'),
	/** Issue 64: a verified publisher's sends go out without review. */
	v.literal('publisher.verified'),
	v.literal('publisher.unverified'),
	/** Issue 64: a send held for review, approved or rejected. */
	v.literal('send.approved'),
	v.literal('send.rejected'),
	/** Issue 64, the moderation queue: an approval or rejection undone, back to waiting. */
	v.literal('send.reopened'),
	/** Design 37: an update to a sent promotion, held for review, approved or rejected. */
	v.literal('update.approved'),
	v.literal('update.rejected'),
	/** Issue 64: a reported or flagged promotion looked at and left in inboxes, and its undo. */
	v.literal('promotion.kept'),
	v.literal('promotion.reopened'),
	/** Issue 65: an admin declined a publisher's request to be verified, with a reason. */
	v.literal('verification.declined'),
	/** Issue 66: a publisher's appeal decided: the decision stands, or it was reversed. */
	v.literal('appeal.upheld'),
	v.literal('appeal.reversed')
);

/** Where a brand's case is (design 38): see `reportCases`. */
export const caseStatus = v.union(
	v.literal('open'),
	v.literal('closed'),
	v.literal('escalated'),
	v.literal('decided')
);
/** Why a case went to Unicorn Email: the brand sent it, ran out of time, or more readers reported it. */
export const caseEscalation = v.union(v.literal('sent'), v.literal('overdue'), v.literal('more'));

/** Where an appeal is (issue 66): `waiting` for an admin, then `upheld` or `reversed`. */
export const appealStatus = v.union(
	v.literal('waiting'),
	v.literal('upheld'),
	v.literal('reversed')
);

/**
 * Where a publisher's request to be verified is (issue 65): `waiting` for its proof to be found,
 * `found` and with an admin, `declined` with the admin's reason, or `verified`.
 */
export const verificationStatus = v.union(
	v.literal('waiting'),
	v.literal('found'),
	v.literal('declined'),
	v.literal('verified')
);

/** Where a subscriber gave consent to follow a publisher (PLAN.md, "Consent and privacy"). */
export const consentSource = v.union(
	v.literal('publisher_page'),
	v.literal('search'),
	v.literal('onboarding'),
	v.literal('discover'),
	v.literal('subscriptions'),
	/** The Brands directory, which replaced Discover (issue 166). */
	v.literal('brands'),
	/** A publisher's shared follow link, `/f/<slug>` (issue 68). */
	v.literal('follow_link'),
	v.literal('seed')
);

/**
 * Where a campaign is (issues 48, 49 and 51). `scheduled` until its time, `publishing` while the
 * fan-out runs, `published` once it has reached every follower. `paused` stops the remaining
 * batches until resumed; `failed` when a batch kept failing, resumed by Try again; `canceled`
 * when a schedule was cancelled or a paused send stopped for good. Delivered copies are kept.
 */
/**
 * `review`: held until an admin approves it, as its publisher isn't verified (issue 64). Nothing
 * goes out, and it isn't the promotion's current revision. `rejected`: an admin refused it; it
 * never goes out.
 */
export const campaignStatus = v.union(
	v.literal('review'),
	v.literal('rejected'),
	v.literal('scheduled'),
	v.literal('publishing'),
	v.literal('paused'),
	v.literal('published'),
	v.literal('failed'),
	v.literal('canceled')
);

/** `removed` is a SuperAdmin takedown (Phase 6); it is audited and can be restored. */
export const promotionStatus = v.union(v.literal('active'), v.literal('removed'));

/**
 * Who can read a promotion: its publisher's followers only, in their inbox, or anyone too, on
 * the publisher's public brand page. Absent means subscribers only.
 */
export const promotionVisibility = v.union(v.literal('subscribers'), v.literal('public'));

/**
 * What a followed publisher may notify the subscriber by (issue 71). Absent on a subscription
 * means nothing: notifications are opt-in, and separate from following.
 */
export const notifyMode = v.union(v.literal('digest'), v.literal('browser'), v.literal('both'));
/** `instant` is an email for each promotion as it arrives, in place of a digest. */
export const digestFrequency = v.union(
	v.literal('instant'),
	v.literal('daily'),
	v.literal('weekly')
);

/** How often a series comes round (issue 79), as in `convex/lib/series.ts`. */
export const seriesRhythm = v.union(v.literal('week'), v.literal('fortnight'), v.literal('month'));

/** A subscriber's label colours (issue 72), named so the app picks the shades. */
export const labelColor = v.union(
	v.literal('sky'),
	v.literal('amber'),
	v.literal('rose'),
	v.literal('emerald'),
	v.literal('violet'),
	v.literal('stone')
);

/** The inbox folders, as `inbox.list` takes them. */
export const inboxFolder = v.union(
	v.literal('inbox'),
	v.literal('unread'),
	v.literal('favorites'),
	v.literal('archive'),
	/** What the subscriber deleted: `hidden` deliveries, which are in no other folder. */
	v.literal('deleted')
);

/**
 * An interactive draft's parts beyond its HTML and CSS (ADR-004, issue 77): the components for
 * its `<unicorn-slot>` elements, in slot order, and its static version, which shares the CSS.
 * Untrusted designer input like the rest of the draft: nothing here is checked against the
 * registry until a preview or publish runs it through `prepareInteractive`.
 */
export const interactiveDraft = v.object({
	manifest: v.array(v.object({ name: v.string(), version: v.string(), props: v.any() })),
	fallbackHtml: v.string()
});

// Clerk establishes identity; these tables establish permissions (PLAN.md, "Roles").
export default defineSchema({
	/** One row per Clerk user, created by the Clerk webhook or on the first authenticated call. */
	users: defineTable({
		/** `identity.tokenIdentifier`: issuer plus subject, unique across auth providers. */
		tokenIdentifier: v.string(),
		/** Clerk user ID (`identity.subject`), which is what Clerk's webhooks carry. */
		clerkId: v.string(),
		email: v.optional(v.string()),
		name: v.optional(v.string()),
		imageUrl: v.optional(v.string()),
		/** When the person deleted their account (issue 57). The row stays, with nothing about them. */
		deletedAt: v.optional(v.number()),
		/**
		 * Name and email as lowercase words, for admin user search (issue 80). Written with
		 * name and email (convex/users.ts) and removed with them. See convex/lib/userSearch.ts.
		 */
		searchText: v.optional(v.string())
	})
		.index('by_token', ['tokenIdentifier'])
		.index('by_clerk_id', ['clerkId'])
		.index('by_email', ['email'])
		.index('by_deleted_name', ['deletedAt', 'name'])
		.searchIndex('search_text', { searchField: 'searchText' }),

	/**
	 * Platform-wide roles: a SuperAdmin runs the site, and a moderator (design 38, "Site Moderator")
	 * decides about promotions of every brand but their own.
	 */
	platformRoles: defineTable({
		userId: v.id('users'),
		role: v.union(v.literal('superadmin'), v.literal('moderator'))
	}).index('by_user', ['userId']),

	/** Who made someone a Site Moderator, or took it away (design 38). Append-only. */
	platformRoleEvents: defineTable({
		actorId: v.id('users'),
		userId: v.id('users'),
		role: v.literal('moderator'),
		granted: v.boolean()
	}).index('by_user', ['userId']),

	publishers: defineTable({
		name: v.string(),
		slug: v.string(),
		status: publisherStatus,
		category: v.string(),
		/** "What will you publish?" from the application. */
		description: v.string(),
		website: v.optional(v.string()),
		cadence: v.optional(v.string()),
		/** Who applied. */
		createdBy: v.id('users'),
		/**
		 * Whoever applied in the app (issue 185), who becomes the owner on approval. Publishers from
		 * the seed have none, as the seed gives them their members itself.
		 */
		appliedBy: v.optional(v.id('users')),
		/** Why, when suspended. */
		statusReason: v.optional(v.string()),
		statusChangedAt: v.optional(v.number()),
		/**
		 * When an admin verified the publisher (issue 64). Until then every send is held for review.
		 * Absent for new publishers; the seed's, and those that existed before the gate, have it.
		 */
		verifiedAt: v.optional(v.number()),
		/**
		 * Publishes and schedules allowed in any 24 hours, in place of `campaigns.publishLimit`.
		 * Set only by the seed, for the core-flow e2e test's publisher. Apart from the plan's sends a month.
		 */
		publishLimit: v.optional(v.number()),
		/** Its plan (issue 78). Absent until one is chosen or set: the first, free one. */
		plan: v.optional(planId),
		/** A smaller plan the owner chose, and the start of the month it takes over. */
		nextPlan: v.optional(v.object({ plan: planId, at: v.number() })),
		/**
		 * What the owner was last emailed about being almost used up, so each is said once: the
		 * limit for followers and seats, the start of the month for sends.
		 */
		toldNear: v.optional(
			v.object({
				followers: v.optional(v.number()),
				sends: v.optional(v.number()),
				seats: v.optional(v.number())
			})
		)
	})
		.index('by_slug', ['slug'])
		.index('by_status', ['status'])
		.index('by_applied_by', ['appliedBy']),

	/** Who may act for a publisher. Unique per (publisher, user): see `memberships.add`. */
	publisherMemberships: defineTable({
		publisherId: v.id('publishers'),
		userId: v.id('users'),
		role: membershipRole
	})
		.index('by_publisher_user', ['publisherId', 'userId'])
		.index('by_user', ['userId']),

	/**
	 * An invitation to join a publisher's team (issue 69, design 21). Emailed to `email`, which the
	 * person joining must be signed in with; `token` is in the link. Waiting until `expiresAt`,
	 * which emailing it again renews.
	 */
	publisherInvites: defineTable({
		publisherId: v.id('publishers'),
		/** Lowercased. */
		email: v.string(),
		role: invitableRole,
		token: v.string(),
		invitedBy: v.id('users'),
		status: inviteStatus,
		/** When it was last emailed, first or again. */
		emailedAt: v.number(),
		expiresAt: v.number(),
		/** Who accepted or declined it, and when, or withdrew it. */
		decidedBy: v.optional(v.id('users')),
		decidedAt: v.optional(v.number())
	})
		.index('by_token', ['token'])
		.index('by_publisher_status', ['publisherId', 'status'])
		.index('by_publisher_email', ['publisherId', 'email']),

	/**
	 * Append-only record of changes to a publisher's team (issue 69): invites, joins, role changes
	 * and removals. Apart from `auditEvents`, which records SuperAdmins' decisions.
	 */
	teamEvents: defineTable({
		publisherId: v.id('publishers'),
		actorId: v.id('users'),
		action: teamAction,
		/** The member acted on, for joins, role changes and removals. */
		userId: v.optional(v.id('users')),
		/** The address invited, for invite actions. */
		email: v.optional(v.string()),
		role: v.optional(membershipRole),
		previousRole: v.optional(membershipRole)
	}).index('by_publisher', ['publisherId']),

	/** A rate limit's state for one action and subject: see `convex/lib/rateLimits.ts`. */
	rateLimits: defineTable({
		/** The action and who it is limited for. */
		key: v.string(),
		/** When the allowance is back to full. */
		fullAt: v.number()
	})
		.index('by_key', ['key'])
		// For the retention clean-up (issue 80): a row whose allowance is full again is no row.
		.index('by_full_at', ['fullAt']),

	/** Append-only record of SuperAdmin actions. Never updated or deleted. */
	/**
	 * A publisher's request to be verified (issue 65), one per publisher. The publisher proves they
	 * own `domain` with a TXT record or a meta tag holding `token`; then an admin decides.
	 */
	publisherVerifications: defineTable({
		publisherId: v.id('publishers'),
		/** The website's domain, without `www.`. */
		domain: v.string(),
		token: v.string(),
		status: verificationStatus,
		requestedBy: v.id('users'),
		/** The last time Check looked for the proof. */
		checkedAt: v.optional(v.number()),
		/** When and where the proof was found, which puts it in the moderation queue. */
		foundAt: v.optional(v.number()),
		foundBy: v.optional(v.union(v.literal('dns'), v.literal('meta'))),
		/** When an admin decided, and their reason when declined. */
		decidedAt: v.optional(v.number()),
		reason: v.optional(v.string())
	})
		.index('by_publisher', ['publisherId'])
		.index('by_status', ['status']),

	/**
	 * When a SuperAdmin last confirmed it's them in a Clerk session, as Clerk's Backend API reported
	 * it (issue 65). Privileged admin actions need one from the last few minutes, for the caller's
	 * own session. One row per session.
	 */
	adminReverifications: defineTable({
		userId: v.id('users'),
		/** Clerk's session ID, the session token's `sid`. */
		sid: v.string(),
		verifiedAt: v.number()
	})
		.index('by_sid', ['sid'])
		// For the retention clean-up (issue 80).
		.index('by_verified_at', ['verifiedAt']),

	/**
	 * A publisher's appeal of an admin's decision about them (issue 66): a takedown or a suspension,
	 * which is `decisionId`, its audit event. At most one per decision.
	 */
	appeals: defineTable({
		publisherId: v.id('publishers'),
		decisionId: v.id('auditEvents'),
		kind: v.union(v.literal('takedown'), v.literal('suspension')),
		/** For a takedown. */
		promotionId: v.optional(v.id('promotions')),
		message: v.string(),
		appealedBy: v.id('users'),
		status: appealStatus,
		decidedBy: v.optional(v.id('users')),
		decidedAt: v.optional(v.number()),
		/** The admin's reply when upheld, which the publisher sees. */
		reply: v.optional(v.string())
	})
		.index('by_decision', ['decisionId'])
		.index('by_publisher', ['publisherId'])
		.index('by_status', ['status']),

	/**
	 * Running totals for a promotion's report (issue 67), kept as things happen so a report never
	 * reads every delivery. Counts people, not deliveries: each delivery counts once per total.
	 * Delivered comes from its campaigns.
	 */
	/**
	 * That a delivery reported an engagement event (ADR-004, issue 76), at most once per delivery
	 * and event name, so a component looping on an event counts once. Read only to keep that
	 * idempotent; publishers see `engagementCounts`, never these.
	 */
	promotionEngagements: defineTable({
		deliveryId: v.id('inboxDeliveries'),
		promotionId: v.id('promotions'),
		/** A registry event name, e.g. `slide-viewed`. */
		event: v.string()
	}).index('by_delivery_event', ['deliveryId', 'event']),

	/**
	 * How many deliveries of a promotion reported each engagement event. Shown to publishers only
	 * at or above `minimumCohort` (threat model T7).
	 */
	engagementCounts: defineTable({
		promotionId: v.id('promotions'),
		publisherId: v.id('publishers'),
		event: v.string(),
		count: v.number()
	}).index('by_promotion_event', ['promotionId', 'event']),

	promotionStats: defineTable({
		promotionId: v.id('promotions'),
		publisherId: v.id('publishers'),
		opened: v.number(),
		expanded: v.number(),
		favorited: v.number(),
		unfollowed: v.number(),
		/** Opens of each subject while a send tests two (issue 79); gone once one is chosen. */
		test: v.optional(
			v.object({
				campaignId: v.id('campaigns'),
				revisionIds: v.array(v.id('publicationRevisions')),
				opened: v.array(v.number())
			})
		)
	}).index('by_promotion', ['promotionId']),

	auditEvents: defineTable({
		actorId: v.id('users'),
		action: auditAction,
		/** The publisher acted on, or the publisher of the promotion acted on. */
		publisherId: v.id('publishers'),
		/** The promotion, for promotion actions. */
		promotionId: v.optional(v.id('promotions')),
		reason: v.optional(v.string()),
		note: v.optional(v.string())
	})
		.index('by_publisher', ['publisherId'])
		/** A user's own actions as an admin, for the user lookup (issue 65). */
		.index('by_actor', ['actorId']),

	/**
	 * A subscriber's consent to receive a publisher's promotions. Each follow inserts a row and
	 * unfollow sets `revokedAt`, so the consent history is kept. At most one row per (subscriber,
	 * publisher) is unrevoked: see `subscriptions.recordConsent`.
	 */
	subscriptions: defineTable({
		subscriberId: v.id('users'),
		publisherId: v.id('publishers'),
		consentedAt: v.number(),
		source: consentSource,
		revokedAt: v.optional(v.number()),
		/** Notices of this publisher's promotions (issue 71). Following again starts with none. */
		notify: v.optional(notifyMode),
		/**
		 * Muted (issue 72): new promotions go straight to Archive, unread, with no browser
		 * notification. Still following, and still in the digest. Following again starts unmuted.
		 */
		muted: v.optional(v.literal(true)),
		/**
		 * The only topics of the publisher's they asked for (issue 79), and when they last chose.
		 * Without `topics` they get everything. May hold a topic since removed.
		 */
		topics: v.optional(v.array(v.id('topics'))),
		topicsAt: v.optional(v.number())
	})
		// `revokedAt` last, so `eq('revokedAt', undefined)` finds the active row.
		.index('by_subscriber_publisher', ['subscriberId', 'publisherId', 'revokedAt'])
		// The subscriber's follows, and a publisher's active followers for fan-out.
		.index('by_subscriber_revoked', ['subscriberId', 'revokedAt'])
		.index('by_publisher_revoked', ['publisherId', 'revokedAt']),

	/**
	 * A publisher's active followers, kept as each follow and unfollow happens (issue 80), so
	 * nothing has to read every subscription to count them: see `convex/lib/followers.ts`.
	 */
	followerCounts: defineTable({
		publisherId: v.id('publishers'),
		count: v.number(),
		/**
		 * The total at the end of each month, oldest first and this month's so far, for the dashboard.
		 * A month nobody followed or unfollowed in may be missing: its total is the one before.
		 */
		months: v.optional(v.array(v.object({ month: v.string(), count: v.number() })))
	}).index('by_publisher', ['publisherId']),

	/**
	 * What a publisher says it writes about (issue 79), at most `maxTopics` at once. A removed
	 * one keeps its row, for the name in the records of those who chose it.
	 */
	topics: defineTable({
		publisherId: v.id('publishers'),
		name: v.string(),
		/** What it covers, in a line. */
		says: v.string(),
		removedAt: v.optional(v.number())
	}).index('by_publisher_removed', ['publisherId', 'removedAt']),

	/**
	 * How many of a publisher's active followers asked for exactly these topics (issue 79), kept
	 * as they choose, like `followerCounts`. A total only: see `convex/lib/topicCounts.ts`.
	 */
	topicChoices: defineTable({
		publisherId: v.id('publishers'),
		/** `topics` joined, to find the set by. */
		key: v.string(),
		/** Sorted. */
		topics: v.array(v.id('topics')),
		count: v.number()
	}).index('by_publisher_key', ['publisherId', 'key']),

	/**
	 * How many of a subscriber's deliveries each folder holds, deleted ones only in Deleted, kept as each
	 * delivery arrives or changes (issue 80), so the folder tabs don't read the whole inbox. Taken
	 * down promotions still count here; `inbox.counts` takes them off. See
	 * `convex/lib/inboxCounts.ts`.
	 */
	inboxCounts: defineTable({
		subscriberId: v.id('users'),
		inbox: v.number(),
		unread: v.number(),
		favorites: v.number(),
		archive: v.number(),
		/** Missing on a row stored before Deleted was a folder, until the inbox next changes. */
		deleted: v.optional(v.number())
	}).index('by_subscriber', ['subscriberId']),

	/** A publisher's promotion. Its content lives in immutable `publicationRevisions`. */
	promotions: defineTable({
		publisherId: v.id('publishers'),
		/** Working title, for the studio. Subscribers see the revision's title. */
		title: v.string(),
		createdBy: v.id('users'),
		status: promotionStatus,
		/** The latest published revision, once there is one. */
		currentRevisionId: v.optional(v.id('publicationRevisions')),
		/** Why, when removed. */
		statusReason: v.optional(v.string()),
		statusChangedAt: v.optional(v.number()),
		/**
		 * A setting, not content: changing it makes no revision and changes no delivery. Absent
		 * means subscribers only, so promotions from before it existed need no migration.
		 */
		visibility: v.optional(promotionVisibility),
		/**
		 * When an admin last looked at it in the moderation queue and kept it (issue 64). Reports
		 * and check warnings from before then are settled; newer ones bring it back.
		 */
		reviewedAt: v.optional(v.number()),
		/** The `reviewedAt` before the last Keep, so Undo can put it back. */
		previousReviewedAt: v.optional(v.number()),
		/** The series that made it (issue 79), and which of its issues it is, from 1. */
		seriesId: v.optional(v.id('series')),
		issue: v.optional(v.number())
	})
		.index('by_publisher', ['publisherId'])
		.index('by_series', ['seriesId'])
		.index('by_publisher_visibility', ['publisherId', 'visibility'])
		// Taken-down promotions, which the inbox's folder counts leave out (issue 80).
		.index('by_status', ['status']),

	/**
	 * A promotion that comes round on a rhythm (issue 79, design 35): `convex/series.ts` makes a
	 * draft before each date, and it goes out only once someone approves it. Whether the next issue
	 * is approved is its campaign's to say, not this row's. Deleted when the series is removed.
	 */
	series: defineTable({
		publisherId: v.id('publishers'),
		/** Only the team sees it. */
		name: v.string(),
		rhythm: seriesRhythm,
		/** The first date, `yyyy-mm-dd`, which all the others are counted from. */
		first: v.string(),
		/** `hh:mm`, in `timeZone`. */
		time: v.string(),
		timeZone: v.string(),
		/** Days before each date that its draft is made. */
		lead: v.number(),
		/** The gallery template the first issue starts from. Absent for blank. */
		startFrom: v.optional(v.id('templates')),
		/** Which date is next, counted from the first as 0. */
		turn: v.number(),
		/** The next date's issue, once its draft is made. */
		nextId: v.optional(v.id('promotions')),
		/** Issues made so far. */
		issues: v.number(),
		/** The date before, when it went by with an issue nobody approved. */
		missedDay: v.optional(v.string()),
		paused: v.optional(v.literal(true)),
		/** The scheduled `series.wake`, so pausing can call it off. */
		wakeJob: v.optional(v.id('_scheduled_functions')),
		createdBy: v.id('users')
	}).index('by_publisher', ['publisherId']),

	/**
	 * A subscriber's report of a promotion they received (issue 54), at most one per subscriber
	 * and promotion: see `inbox.report`. Publishers never see who reported, or the note.
	 */
	promotionReports: defineTable({
		promotionId: v.id('promotions'),
		publisherId: v.id('publishers'),
		reporterId: v.id('users'),
		/** The revision they were reading. */
		revisionId: v.id('publicationRevisions'),
		reason: v.string(),
		note: v.optional(v.string()),
		/** The brand's case it went to first (design 38). Absent for one Unicorn Email looks at. */
		caseId: v.optional(v.id('reportCases'))
	})
		.index('by_promotion_reporter', ['promotionId', 'reporterId'])
		.index('by_reporter', ['reporterId'])
		.index('by_case', ['caseId']),

	/**
	 * Minor reports about one promotion, for its brand to answer (design 38). `open` until the brand
	 * closes it or it goes to Unicorn Email (`escalated`); `decided` once Unicorn Email has kept the
	 * promotion or taken it down. At most one that isn't decided per promotion: `lib/reportCases.ts`.
	 */
	reportCases: defineTable({
		promotionId: v.id('promotions'),
		publisherId: v.id('publishers'),
		status: caseStatus,
		/** When it goes to Unicorn Email by itself, if it's still open. */
		dueAt: v.number(),
		/** How the brand closed it. Kept when it's escalated later. */
		closed: v.optional(v.object({ by: v.id('users'), at: v.number(), reply: v.string() })),
		/** Readers who reported it after that. */
		reportsSinceClosed: v.optional(v.number()),
		escalation: v.optional(
			v.object({
				why: caseEscalation,
				at: v.number(),
				/** When someone at the brand sent it: who, and what they wrote. */
				by: v.optional(v.id('users')),
				message: v.optional(v.string())
			})
		),
		decision: v.optional(
			v.object({
				outcome: v.union(v.literal('kept'), v.literal('removed')),
				at: v.number(),
				/** Where it was before, for an undo. */
				before: v.union(v.literal('open'), v.literal('closed'), v.literal('escalated'))
			})
		)
	})
		.index('by_promotion', ['promotionId'])
		.index('by_publisher_status', ['publisherId', 'status'])
		.index('by_status', ['status']),

	/**
	 * Designer-authored HTML and CSS (issue 41). Without `promotionId` it is a template in the
	 * publisher's gallery, a starting point. With one, it is that promotion's own draft: new
	 * promotions copy a gallery template, so editing one never changes another. `html` and `css`
	 * are the working copy, written by autosave; `templateRevisions` keeps the history.
	 * Untrusted: sanitized whenever it is shown or stored as an artifact (`convex/lib/sanitize`),
	 * and never rendered outside the sandboxed frame.
	 */
	templates: defineTable({
		publisherId: v.id('publishers'),
		name: v.string(),
		/** Set when this is a promotion's draft. */
		promotionId: v.optional(v.id('promotions')),
		/** The gallery template a promotion's draft was started from, for "used in" counts. */
		startedFrom: v.optional(v.id('templates')),
		html: v.string(),
		css: v.string(),
		/**
		 * Set when the draft is interactive (ADR-004, issue 77): the components for its
		 * `<unicorn-slot>` elements and its static version. Part of the working copy, so the same
		 * `version` covers it.
		 */
		interactive: v.optional(interactiveDraft),
		/**
		 * The concurrency token: bumped by every write to the working copy. A save names the
		 * version it started from and is refused if someone else wrote since.
		 */
		version: v.number(),
		createdBy: v.id('users'),
		updatedBy: v.id('users'),
		updatedAt: v.number()
	})
		// `promotionId` undefined: the gallery.
		.index('by_publisher_promotion', ['publisherId', 'promotionId'])
		.index('by_promotion', ['promotionId'])
		.index('by_started_from', ['startedFrom']),

	/**
	 * The studio's interactive preview of a draft (ADR-004, issue 77): one row per template,
	 * overwritten each time, holding exactly what `prepareInteractive` returns for the draft, so
	 * sanitized and checked against the registry. Written only by `templates.preparePreview` and
	 * served only on a preview link to the frames server. Never an artifact: it isn't in
	 * `renderArtifacts`, so publishing can't pick it up.
	 */
	interactivePreviews: defineTable({
		templateId: v.id('templates'),
		publisherId: v.id('publishers'),
		html: v.string(),
		css: v.string(),
		manifest: v.array(v.object({ name: v.string(), version: v.string(), props: v.any() })),
		/** SHA-256 of what is stored, hex. A preview link names it, so an older link stops working. */
		version: v.string(),
		updatedAt: v.number()
	})
		.index('by_template', ['templateId'])
		// For the retention clean-up (issue 80).
		.index('by_updated_at', ['updatedAt']),

	/**
	 * A snapshot of a template's working copy, for its history. Inserted once and never patched
	 * or deleted: restoring an old one makes a new one.
	 */
	/**
	 * A publisher's snippet (issue 70, design 22): a named piece of HTML to insert in any of
	 * their promotions. Inserting copies it, so editing or deleting one never changes a promotion.
	 * Untrusted, like templates: sanitized wherever it is shown.
	 */
	snippets: defineTable({
		publisherId: v.id('publishers'),
		name: v.string(),
		html: v.string(),
		createdBy: v.id('users'),
		updatedAt: v.number()
	}).index('by_publisher', ['publisherId']),

	templateRevisions: defineTable({
		templateId: v.id('templates'),
		/** Copied from the template, so tenant checks need no extra read. */
		publisherId: v.id('publishers'),
		/** 1, 2, 3… per template. */
		number: v.number(),
		/** The template's `version` this snapshot captured. */
		version: v.number(),
		html: v.string(),
		css: v.string(),
		/** The template's `interactive` this snapshot captured; absent for a static draft. */
		interactive: v.optional(interactiveDraft),
		/** What changed, in the author's or the app's words: "New headline", "Restored revision 2". */
		note: v.string(),
		createdBy: v.id('users')
	}).index('by_template_number', ['templateId', 'number']),

	/**
	 * A published version of a promotion. Inserted once and never patched or deleted: edits
	 * publish a new revision, and deliveries keep pointing at the one they were sent.
	 */
	publicationRevisions: defineTable({
		promotionId: v.id('promotions'),
		/** Copied from the promotion, so tenant checks need no extra read. */
		publisherId: v.id('publishers'),
		/** 1, 2, 3… per promotion: see `promotions.publishRevision`. 0 for a test send. */
		number: v.number(),
		title: v.string(),
		preheader: v.string(),
		/**
		 * The static artifact. For an interactive revision (ADR-004) this is its static fallback,
		 * which every view shows unless the interactive tier is on and its components are live.
		 */
		artifactId: v.id('renderArtifacts'),
		/**
		 * An interactive revision's artifact: HTML with `<unicorn-slot>` elements, and a manifest.
		 * Shown only in the interactive frame, on the third origin.
		 */
		interactiveArtifactId: v.optional(v.id('renderArtifacts')),
		publishedBy: v.id('users'),
		publishedAt: v.number(),
		/**
		 * A test send's frozen copy (issue 50), delivered only to the member who sent it. Never a
		 * promotion's current revision, and never part of a campaign.
		 */
		test: v.optional(v.literal(true))
	}).index('by_promotion_number', ['promotionId', 'number']),

	/**
	 * Sanitized, compiled promotion content, rendered as-is by `PromotionFrame`. Identical for
	 * every recipient, so it never holds subscriber data. Immutable, like revisions.
	 */
	renderArtifacts: defineTable({
		publisherId: v.id('publishers'),
		/** Sanitized body markup (`PromotionSource.html`). */
		html: v.string(),
		/** Sanitized, compiled CSS (`PromotionSource.css`). */
		css: v.string(),
		/**
		 * For an interactive artifact only (ADR-004): the components placed, in slot order, each
		 * with its registry name, version and props, checked by `storeInteractiveArtifact`. Props
		 * are `v.any()` because each component's schema, in the registry, is what checks them.
		 */
		manifest: v.optional(
			v.array(v.object({ name: v.string(), version: v.string(), props: v.any() }))
		),
		/**
		 * SHA-256 of `html` and `css` (and the manifest, for an interactive artifact), hex, so a
		 * publisher's identical artifacts can be shared.
		 */
		contentHash: v.string(),
		/** UTF-8 bytes of `html` plus `css`, plus the manifest's JSON for an interactive artifact. */
		byteSize: v.number()
	}).index('by_publisher_hash', ['publisherId', 'contentHash']),

	/**
	 * An image a publisher uploaded for its promotions (issue 46), in Convex file storage. Served
	 * at a stable https URL (`assetPath`) that templates use in `<img src>` and CSS. The type is
	 * what the file's bytes are, checked on upload.
	 */
	assets: defineTable({
		publisherId: v.id('publishers'),
		storageId: v.id('_storage'),
		name: v.string(),
		contentType: v.string(),
		/** Bytes. */
		size: v.number(),
		createdBy: v.id('users')
	})
		.index('by_publisher', ['publisherId'])
		.index('by_storage', ['storageId']),

	/**
	 * Tailwind output already compiled at publish (issue 43), so publishing the same source again
	 * doesn't compile it again. `key` hashes the preset version, the CSS and the HTML's classes:
	 * everything the output depends on. Not sanitized; it is CSS on its way to `storeArtifact`.
	 */
	tailwindBuilds: defineTable({
		key: v.string(),
		css: v.string()
	}).index('by_key', ['key']),

	/**
	 * One send of a revision to a publisher's followers (issue 48). Made by `campaigns.publish`,
	 * which freezes the revision first, so editing the draft afterwards changes nothing here.
	 */
	campaigns: defineTable({
		publisherId: v.id('publishers'),
		promotionId: v.id('promotions'),
		revisionId: v.id('publicationRevisions'),
		createdBy: v.id('users'),
		status: campaignStatus,
		/**
		 * Chosen by the client for one Publish request. Repeating the request with the same key
		 * returns this campaign instead of making another.
		 */
		idempotencyKey: v.string(),
		/** The draft's `version` it was published from. Seeded campaigns had no draft. */
		draftVersion: v.optional(v.number()),
		/**
		 * The topics it is about (issue 79): only followers who chose one, or who get everything,
		 * are sent it. Absent for a send to everyone.
		 */
		topics: v.optional(v.array(v.id('topics'))),
		/**
		 * Two subjects tried on part of its followers (issue 79), A then B, before the one opened
		 * more goes to the rest: see `lib/subjectTests.ts`. Totals only. Each subject is a revision
		 * of its own, and `revisionId` is A's until one is chosen.
		 */
		subjectTest: v.optional(
			v.object({
				revisionIds: v.array(v.id('publicationRevisions')),
				/** Percent of the followers in the test, both subjects together. */
				share: v.number(),
				/** How long opens are counted once the test's copies are out. */
				hours: v.number(),
				delivered: v.array(v.number()),
				/** Set when the test's copies are all out. */
				endsAt: v.optional(v.number()),
				/** Set when a subject was chosen for the rest: how, and the opens by then. */
				result: v.optional(
					v.object({
						chosen: v.union(v.literal(0), v.literal(1)),
						how: v.union(v.literal('opened'), v.literal('close'), v.literal('picked')),
						opened: v.array(v.number()),
						at: v.number()
					})
				)
			})
		),
		/** Followers it was for when it started going out. A total only; nobody is named. */
		audience: v.number(),
		/** Deliveries made so far, counted by the fan-out. */
		delivered: v.number(),
		/** When it started going out, or, while scheduled, when it is due to. */
		startedAt: v.number(),
		/** The time chosen with Later, for a scheduled campaign. */
		scheduledFor: v.optional(v.number()),
		/** The scheduled start, so rescheduling or cancelling can call it off. */
		scheduledStart: v.optional(v.id('_scheduled_functions')),
		finishedAt: v.optional(v.number()),
		/** Held for review when it was published, whatever has happened since (issue 64). */
		held: v.optional(v.literal(true)),
		/** The admin's reason, when a send held for review was rejected. Never the note. */
		rejectedReason: v.optional(v.string()),
		/**
		 * The prepublish checks' warnings when it was published (issue 64), which don't stop a send
		 * but put the promotion in the moderation queue. `flagged` is set with them, for the index.
		 */
		warnings: v.optional(v.array(v.string())),
		flagged: v.optional(v.literal(true)),
		/**
		 * The revision its deliveries show since the publisher updated it without sending it again
		 * (design 37), and when. `revisionId` stays the one that went out: see `lib/updates.ts`.
		 */
		update: v.optional(v.object({ revisionId: v.id('publicationRevisions'), at: v.number() })),
		/** An update waiting for review, from a publisher who isn't verified. */
		pendingUpdate: v.optional(
			v.object({
				revisionId: v.id('publicationRevisions'),
				draftVersion: v.number(),
				at: v.number(),
				warnings: v.array(v.string())
			})
		),
		/** The admin's reason, when the last update was rejected. Never the note. */
		updateRejected: v.optional(v.string())
	})
		.index('by_publisher', ['publisherId'])
		// For a month's sends (issue 78): `startedAt` is when it went, or is due to.
		.index('by_publisher_started', ['publisherId', 'startedAt'])
		.index('by_status', ['status'])
		.index('by_flagged', ['flagged'])
		.index('by_pending_update', ['pendingUpdate.at'])
		.index('by_publisher_key', ['publisherId', 'idempotencyKey'])
		.index('by_promotion', ['promotionId']),

	/**
	 * The fan-out of one campaign: batches of the publisher's active subscriptions, each batch a
	 * scheduled mutation (`convex/fanout.ts`). `cursor` is where the next batch starts, saved by
	 * the batch before it, so a retry or a resume carries on from there.
	 */
	deliveryJobs: defineTable({
		campaignId: v.id('campaigns'),
		/**
		 * `waiting` until a scheduled campaign starts; `running` while batches go out; `paused`
		 * and `canceled` follow the campaign; `done` or `failed` at the end.
		 */
		status: v.union(
			v.literal('waiting'),
			v.literal('running'),
			v.literal('paused'),
			v.literal('done'),
			v.literal('failed'),
			v.literal('canceled')
		),
		/** A pagination cursor over `subscriptions.by_publisher_revoked`; null before the first. */
		cursor: v.union(v.string(), v.null()),
		batches: v.number(),
		/** Failed tries of the current batch, reset by each batch that succeeds. */
		attempts: v.number(),
		/** Why the last try failed, for the logs and the admin. Never shown to the publisher. */
		lastError: v.optional(v.string()),
		/** When a batch last ran or failed, so the watchdog can tell a stalled job. */
		updatedAt: v.number()
	})
		.index('by_campaign', ['campaignId'])
		.index('by_status_updated', ['status', 'updatedAt']),

	/**
	 * A promotion in one subscriber's inbox. Readable only by `subscriberId`. `revisionId` is the
	 * one it was sent with; what it shows is that, or its campaign's `update` (design 37), and never
	 * one the client supplies. Title, preheader and
	 * publisher name are copied in at delivery, for list rows and search. A test send (issue 50)
	 * has no campaign, so it is in no campaign's counts, and is labelled Test in the inbox.
	 */
	inboxDeliveries: defineTable({
		subscriberId: v.id('users'),
		publisherId: v.id('publishers'),
		/** The campaign that sent it. None for a test send. */
		campaignId: v.optional(v.id('campaigns')),
		promotionId: v.id('promotions'),
		revisionId: v.id('publicationRevisions'),
		receivedAt: v.number(),
		title: v.string(),
		preheader: v.string(),
		publisherName: v.string(),
		/** `title` and `publisherName`, for the search index, which takes one field. */
		searchText: v.string(),
		read: v.boolean(),
		favorite: v.boolean(),
		archived: v.boolean(),
		/** Deleted by the subscriber: only in the Deleted folder, until they restore it or
		 * delete it permanently, which deletes this row. */
		hidden: v.boolean(),
		/** A test send to the member who made it. */
		test: v.optional(v.literal(true)),
		/**
		 * When the subscriber first opened it, and first opened it full screen (issue 67). Set once,
		 * for the publisher's totals; never shown to the publisher one by one.
		 */
		openedAt: v.optional(v.number()),
		expandedAt: v.optional(v.number()),
		/** The subscriber unfollowed within a week of it arriving, counted once. */
		unfollowedAfter: v.optional(v.literal(true))
	})
		.index('by_subscriber_received', ['subscriberId', 'receivedAt'])
		// A subscriber's deliveries of a taken-down promotion, for the folder counts.
		.index('by_subscriber_promotion', ['subscriberId', 'promotionId'])
		// One delivery per campaign and subscriber: see `deliveries.deliver`.
		.index('by_campaign_subscriber', ['campaignId', 'subscriberId'])
		// Folders, newest first. Inbox and Archive: `archived` false or true.
		.index('by_subscriber_archived', ['subscriberId', 'hidden', 'archived', 'receivedAt'])
		.index('by_subscriber_unread', ['subscriberId', 'hidden', 'archived', 'read', 'receivedAt'])
		.index('by_subscriber_favorite', ['subscriberId', 'hidden', 'favorite', 'receivedAt'])
		// Deleted, which holds both inbox and archived ones.
		.index('by_subscriber_hidden', ['subscriberId', 'hidden', 'receivedAt'])
		// Publisher filter on Inbox and Archive; Unread filters `read` within it. Favorites with a
		// publisher filter `by_subscriber_favorite` instead, as they span Inbox and Archive.
		.index('by_subscriber_publisher', [
			'subscriberId',
			'publisherId',
			'hidden',
			'archived',
			'receivedAt'
		])
		.searchIndex('search_title_publisher', {
			searchField: 'searchText',
			filterFields: ['subscriberId', 'publisherId', 'hidden', 'archived', 'read', 'favorite']
		}),

	/**
	 * That a subscriber permanently deleted their delivery while its campaign was still going out,
	 * so the rest of the send doesn't deliver it to them again. Kept only for such a campaign: once
	 * it is all sent, nothing would.
	 */
	erasedDeliveries: defineTable({
		campaignId: v.id('campaigns'),
		subscriberId: v.id('users')
	})
		.index('by_campaign_subscriber', ['campaignId', 'subscriberId'])
		.index('by_subscriber', ['subscriberId']),

	/**
	 * A subscriber's notification channels (issue 71): the email digest and browser
	 * notifications, both off until they turn them on. Which publishers use them is on each
	 * subscription. Notices only: a promotion's name and publisher, never the promotion.
	 */
	/** A subscriber's own labels for promotions in their inbox (issue 72). */
	labels: defineTable({
		userId: v.id('users'),
		name: v.string(),
		color: labelColor,
		createdAt: v.number()
	}).index('by_user', ['userId', 'name']),

	/**
	 * Which label is on which delivery. A table rather than a list on the delivery, so a label's
	 * promotions can be read newest first from `by_label`.
	 */
	deliveryLabels: defineTable({
		subscriberId: v.id('users'),
		deliveryId: v.id('inboxDeliveries'),
		labelId: v.id('labels'),
		/** The delivery's, for ordering a label newest first. */
		receivedAt: v.number()
	})
		.index('by_delivery', ['deliveryId', 'labelId'])
		.index('by_label', ['labelId', 'receivedAt'])
		.index('by_subscriber', ['subscriberId']),

	/** A saved search with filters, shown as a tab beside the folders (issue 72). */
	savedViews: defineTable({
		userId: v.id('users'),
		name: v.string(),
		folder: inboxFolder,
		/** Search text, trimmed; empty for none. */
		q: v.string(),
		publisherId: v.optional(v.id('publishers')),
		labelId: v.optional(v.id('labels')),
		unread: v.optional(v.literal(true)),
		createdAt: v.number()
	}).index('by_user', ['userId', 'createdAt']),

	notificationSettings: defineTable({
		userId: v.id('users'),
		digest: v.boolean(),
		frequency: digestFrequency,
		/** IANA time zone from their browser, so the digest comes at 8am where they are. */
		timeZone: v.string(),
		browser: v.boolean(),
		/** When the last digest was due; the next lists what arrived after. */
		digestSentAt: v.optional(v.number()),
		/** When they went from `instant` to a digest, which lists nothing already emailed. */
		instantUntil: v.optional(v.number()),
		/** For each digest's one-click unsubscribe link, which works signed out. */
		unsubscribeToken: v.string()
	})
		.index('by_user', ['userId'])
		.index('by_digest', ['digest'])
		.index('by_unsubscribe_token', ['unsubscribeToken']),

	/** A browser that allowed notifications (Web Push), for `notificationSettings.browser`. */
	pushSubscriptions: defineTable({
		userId: v.id('users'),
		endpoint: v.string(),
		p256dh: v.string(),
		auth: v.string(),
		createdAt: v.number()
	})
		.index('by_user', ['userId'])
		.index('by_endpoint', ['endpoint']),

	featureFlags: defineTable({
		name: featureFlagName,
		enabled: v.boolean()
	}).index('by_name', ['name'])
});
