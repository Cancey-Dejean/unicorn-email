# External security review: brief

- **For:** the independent reviewers of issue [#63](https://github.com/Cancey-Dejean/unicorn-email/issues/63)
- **Written:** 2026-11-28
- **Design records:** [ADR-002](../adr/002-content-trust-boundary.md) (the content trust boundary) and, for context only, [ADR-004](../adr/004-interactive-promotions.md) with its [threat model](threat-model-interactive-promotions.md)

## Why we want a review

Unicorn Email is a receive-only promotional inbox. Publishers write promotions in HTML, CSS and Tailwind, and subscribers read them in the app. Everything a publisher writes is untrusted. Today the only evidence that it is contained is our own tests.

Two decisions wait on this review:

1. Leaving the content origin on for everyone (the `contentOrigin` flag, issue 62).
2. Building interactive promotions (Phase 11), which will run scripts in the frame. ADR-004 requires this review to finish before that tier is on for anyone.

## What we want you to try to break

The claims below are what we believe holds. A way to break any of them is a finding.

### 1. The sanitizer

`convex/lib/sanitize/`. An allowlist policy (`policy.ts`), HTML parsed and serialized again with parse5 (`html.ts`), CSS parsed with css-tree (`css.ts`), URL checks (`urls.ts`).

- Stored output contains no script, event handler, `javascript:` or other non-`https:` link, form, form control, embedded document (`iframe`, `object`, `embed`), inline SVG or MathML.
- Images are only `https:` or `data:` images, in `src`, `srcset`, style attributes and CSS alike.
- CSS has no `@import`, no remote fonts, and can't close the `<style>` element it is placed in.
- Sanitized output parses back to the same tree, and sanitizing it again changes nothing. Mutation XSS, parser differentials between parse5 and browsers, and namespace confusion are the attacks we most want tried.
- Oversized input (over 200,000 characters of HTML or CSS) is refused before parsing, and output over 600,000 bytes is refused.

### 2. The one write path

- `storeArtifact` in `convex/promotions.ts` is the only code that writes `renderArtifacts`, and it always sanitizes what it is given. No Convex function, public or internal, lets a caller store or serve content that skipped it.
- Tailwind runs before the sanitizer, in a Web Worker in the studio (`lib/tailwind/`) and in an internal action at publish (`convex/tailwind.ts`, `convex/lib/tailwind/`). Its output is sanitized like any other CSS. Designer input reaching the compiler is in scope.

### 3. The frame

`components/promotion-frame.tsx`, with the document built in `convex/lib/promotionDocument.ts`.

- The sandbox is exactly `allow-popups allow-popups-to-escape-sandbox`: no scripts, no same-origin, no forms, no top navigation, no modals, no downloads.
- The frame's CSP is `default-src 'none'`, inline styles only, images from `<site URL>/assets/` and `data:`, fonts from `data:`, `form-action 'none'`, and no `connect-src`.
- Promotion content can't reach the app's cookies, storage, DOM, the Clerk session or the Convex auth token.
- Content can't make a request to any host but our asset route, so it can't track readers (no tracking pixels, no CSS-based exfiltration).
- Links open in a new tab (`<base target="_blank">`) and send no referrer.

### 4. The content origin

`GET <deployment>.convex.site/content/<artifact ID>?p=…&e=…&s=…`, in `convex/http.ts`, `convex/lib/contentLinks.ts` and `convex/lib/contentOrigin.ts`.

- A link is HMAC-SHA-256 over the promotion ID, artifact ID and expiry, and lasts one to two hours. It can't be forged, extended, or moved to another promotion or artifact.
- Only a recipient of a delivery (`inbox.contentLink`), anyone for a public promotion (`brands.contentLink`) and a SuperAdmin (`admin.contentLink`) get one. Nobody gets a link to a promotion they couldn't read in the app.
- A takedown answers `410`, even on a link handed out before it.
- The response carries the CSP above plus `frame-ancestors` limited to the app and `sandbox` repeating the frame's, so a document opened on its own still has no scripts and an opaque origin.
- The origin sets and reads no cookies, and the browser sends it none of the app's.
- Turning the flag off sends every reader back to the `srcdoc` frame at once, with no deploy.

### 5. Uploaded images

`<deployment>.convex.site/assets/<asset ID>`, in `convex/http.ts`, `convex/assets.ts` and `convex/lib/assets.ts`.

- An upload's type comes from its bytes. Only PNG, JPEG, GIF, WebP and AVIF are accepted, and SVG never is.
- Files are served with their detected type, `nosniff` and `Content-Security-Policy: default-src 'none'; sandbox`, so no upload is ever treated as a page. Polyglot files are worth trying.

## Out of scope

- Clerk and Convex themselves, Vercel's platform, and denial of service against any of them.
- Social engineering of our staff.
- Interactive promotions. They get their own penetration test (issue #77, [brief](penetration-test-brief.md)).

These are in scope only where they affect the claims above:

- Authorization in the rest of the Convex API, such as who may publish or read a delivery. We'd still like to hear about anything you notice.
- The app's own pages. They send no Content-Security-Policy header of their own; we'd like your view on whether that matters to the boundary.

## The code

The repository is public at <https://github.com/Cancey-Dejean/unicorn-email>. Review the commit on `main` that we name when the engagement starts, so findings refer to fixed code.

| Area                         | Where                                                                         |
| ---------------------------- | ----------------------------------------------------------------------------- |
| Sanitizer policy and parsers | `convex/lib/sanitize/`                                                        |
| The only artifact write      | `storeArtifact` in `convex/promotions.ts`                                     |
| Tailwind compile             | `convex/tailwind.ts`, `convex/lib/tailwind/`, `lib/tailwind/`                 |
| Frame and document           | `components/promotion-frame.tsx`, `convex/lib/promotionDocument.ts`           |
| Content origin               | `convex/http.ts`, `convex/lib/contentLinks.ts`, `convex/lib/contentOrigin.ts` |
| Link issuing                 | `contentLink` in `convex/inbox.ts`, `convex/brands.ts`, `convex/admin.ts`     |
| Assets                       | `convex/assets.ts`, `convex/lib/assets.ts`                                    |
| Feature flags                | `convex/featureFlags.ts`                                                      |

Our regression suite for the boundary is `convex/lib/sanitize/sanitize.test.ts`, `lib/promotion-document.test.ts`, `convex/content.test.ts` and `e2e/studio.spec.ts`. Run it with `vp test` and `vp run test:e2e`. The README covers setup.

## Where to test

**Not production.** Real subscribers read promotions at `unicornemail.com`.

We will give you a Convex development deployment and Clerk development instance of your own, seeded with `vp run seed`. Our shared one also runs our CI, and your traffic there would break it. Your environment will have:

- a designer account for each seeded publisher, to write and publish promotions;
- subscriber accounts that follow them, to read what you publish;
- a SuperAdmin account, for takedowns and the admin view;
- the content origin set up and its flag on, as in production.

If you can't run the app locally, ask us for a deployed copy that points at your environment.

## Rules

- Only the environment we give you.
- No automated scanning of `unicornemail.com` or `quick-guanaco-269.convex.site`, our production hosts.
- Report a critical finding as soon as you confirm it, rather than waiting for the report.
- Keep findings private until we've fixed them. The repository is public, so please don't open GitHub issues or pull requests about them.

## What we want back

For each finding:

- **Severity:** critical, high, medium or low.
- **Claim broken:** which claim above it breaks, or "new" if it's something we didn't think of.
- **Reproduction:** the input, the steps and what you saw, as source a designer could paste into the studio where that applies.
- **Fix:** what you suggest.

Also tell us which claims you tested and couldn't break, and how hard you tried. That is as useful to us as the findings.

## What happens next

We triage every finding, as issue #63 asks. Every critical is fixed, with a regression test, before the content origin stays on for everyone and before interactive promotions start. We'll ask you to check the fixes for criticals and highs.
