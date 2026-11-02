# Launch checklist results

Run for issue #60 on 2026-11-01, against commit `bfca609` on the Convex and Clerk development deployments. **Production doesn't exist yet**, so nothing here was checked on the live site. `docs/production.md` lists what to re-check there.

**Result:** 9 of 11 items are met on development. Two are open, each with a linked issue.

| Item                                     | Result   | Evidence                                                                                                                                                                                                                                                         |
| ---------------------------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Route and function access                | Met      | `e2e/personas.spec.ts` for each persona's routes. `convex/lib/auth.test.ts` fails if a public function doesn't call an authorization helper. Refusals tested module by module, and cross-publisher and cross-subscriber in `studio` and `inbox` e2e.             |
| Sanitized content is contained           | Met      | `convex/lib/sanitize/sanitize.test.ts`, `convex/deliveries.test.ts` (stores only sanitized content), and `e2e/studio.spec.ts` and `e2e/public-pages.spec.ts` (the frame's document can't be reached).                                                            |
| Opt-in and unfollow                      | Met      | `convex/subscriptions.test.ts`, and `convex/campaigns.test.ts` (someone who unfollows mid fan-out gets nothing). `deliver` checks for an active subscription for each delivery.                                                                                  |
| Retries can't duplicate                  | Met      | `convex/campaigns.test.ts` (running a job again or twice at once, retried batches, 2,000 followers) and `convex/deliveries.test.ts`.                                                                                                                             |
| Same revision in pane and immersive view | Met      | `e2e/inbox.spec.ts` shows both use the same revision. This doesn't compare them pixel by pixel.                                                                                                                                                                  |
| Keyboard, screen reader, mobile, motion  | **Open** | Automated scans and keyboard and reduced-motion tests pass (`e2e/a11y.spec.ts`). Firefox, real Safari and iPhone, and VoiceOver haven't been checked: #188.                                                                                                      |
| Suspend and take down                    | Met      | `convex/admin.test.ts`, `e2e/admin.spec.ts` and `e2e/public-pages.spec.ts`.                                                                                                                                                                                      |
| Monitoring, backups, rollback, ownership | **Open** | Written down in `docs/production.md`, but untried. Real Sentry delivery and a rollback need production: #59.                                                                                                                                                     |
| No compose, reply or forward             | Met      | `e2e/inbox.spec.ts` checks the inbox UI. Convex has no such function, and no code sends email. `sendTest` only puts a test in the publisher's own inbox.                                                                                                         |
| Signed-out visitors                      | Met      | `e2e/signed-out.spec.ts`, `e2e/public-pages.spec.ts` and `convex/brands.test.ts`. Besides brands, visitors also reach home, sign-in, sign-up, the privacy policy and the account-deleted page. `/design` is open on development and returns a 404 in production. |
| Subscribers-only stays private           | Met      | `convex/brands.test.ts` (making it subscribers only hides it at once) and `e2e/public-pages.spec.ts`.                                                                                                                                                            |

## Known limits

- **No outside security review.** The containment evidence is this project's own tests. The separate content origin (#61) and external review (#63) are planned for after launch, per ADR-002.
- **Function access is tested by sampling.** The check that every function calls a helper is complete, but refusals aren't tested for every function and persona pairing.
- **Two flaky tests, causes unknown.** Each failed once in the last six CI runs and passed on retry. In `e2e/publishers.spec.ts`, the Follow dialog didn't open. In `e2e/a11y.spec.ts`, focus was outside an open dialog right after Tab, which didn't happen in 15 local repeats. That test now waits for focus to settle and names the element if it stays outside: #188.

## Also needed before launch

These aren't on the checklist:

- Publish the privacy policy: #193.
- Check the `user.deleted` webhook is on in Clerk, for development and production.
