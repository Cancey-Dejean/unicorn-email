# Data retention

- **Issue:** [#80](https://github.com/Cancey-Dejean/unicorn-email/issues/80)
- **Written:** 2026-11-30
- **Status:** Proposed. The periods below are what the code does; the owner confirms them, and the [privacy policy](privacy-policy.md) says the same before launch (#193).

Unicorn Email is an inbox: what a subscriber received is theirs to keep, and what a publisher sent is the record of what they sent. So nothing a person wrote or received is deleted on a timer. What is deleted on a timer is operational data that no longer does anything.

## Kept until someone deletes it

| Data                                                             | Kept until                                                                                                          |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| A subscriber's inbox: deliveries, labels, saved views            | They delete their account (`account.ts`), or hide a promotion                                                       |
| Consent: `subscriptions`, with when they followed and unfollowed | Kept after unfollowing, as the record of consent. Account deletion revokes every follow                             |
| Promotions, published revisions and their artifacts              | Kept, so inboxes keep showing what was sent. A takedown removes a promotion from view, not the record               |
| Templates, their history, snippets and assets                    | The publisher deletes them. Uploads never registered as assets are removed after a day (`assets.removeOrphanFiles`) |
| Campaigns, their jobs and counts                                 | Kept: they are the publisher's send history and the totals in its reports                                           |
| Series: their name, rhythm and dates                             | The publisher removes them. The promotions they made stay, like any others                                          |
| `auditEvents`, `teamEvents`, appeals, reports, verifications     | Kept. Admin and team records are append-only, for accountability                                                    |
| `reportCases`: how a brand answered reports, and when            | Kept, as the record of what was done. A deleted account's replies stay, without their name                          |
| `platformRoleEvents`: who was made a Site Moderator, and by whom | Kept, append-only, for accountability                                                                               |
| Engagement: `promotionEngagements`, `engagementCounts`           | Kept: one row per delivery and event, so a count can't be inflated by repeating it                                  |

## Deleted on a timer

`convex/retention.ts`, run daily at 04:30 UTC by `crons.ts`, in batches of 500 of each kind until none is left.

| Data                   | Deleted                                     | Why it's safe                                                                                       |
| ---------------------- | ------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `rateLimits`           | Once the allowance is full again            | A full allowance and no row mean the same thing                                                     |
| `adminReverifications` | A day after they stop counting (10 minutes) | An old confirmation never lets anyone in; the extra day is for support questions                    |
| `interactivePreviews`  | Not prepared for 7 days                     | A preview link lasts 10 minutes, and the studio prepares the preview again when the draft is opened |
| `tailwindBuilds`       | 30 days after they were cached              | A cache: a miss compiles again, which counts against the publisher's compile limit once             |

Already in place before this policy: notification digests are claimed as they're sent, and a deleted Clerk user's data is erased when Clerk says so.

## Not decided yet

- **Test sends.** A designer's test copies stay in their own inbox like any delivery. Deleting them after, say, 30 days would need their revisions and artifacts deleted with them where nothing else uses them.
- **Promotions taken down.** Kept today as the record of what was sent and why it was taken down. A period after which their content is deleted, keeping the audit record, is the owner's call.
- **Archival.** Nothing is moved to cold storage. At the sizes in [load-testing.md](load-testing.md) Convex keeps everything online; archival is worth revisiting once storage costs say so.
