# ADR-002: Content trust boundary

- **Status:** Accepted, 2026-10-10. Extended 2026-10-25 for the studio preview, the sanitizer boundary and the path to a separate content origin (issue #45); previously titled "Promotion frame sandbox".
- **Context:** issues #16 and #45; trust model in [PLAN.md](../PLAN.md#trust-model)

## Context

Designer-authored HTML and CSS is untrusted. A malicious designer, or one whose account is taken over, could try credential theft, phishing overlays, tracking, reading another person's data or abusing resources. That content is shown in three places: the inbox reading pane, the immersive reader and the studio's live preview.

The plan called for rendering it in `<iframe sandbox="" srcdoc>`: no scripts, opaque origin. Building the frame showed a problem with a completely empty sandbox. Links still work, but with no popup permission a clicked link navigates the frame itself. The promotion is replaced inside the reading pane by the destination site, or by a blank frame when that site refuses to be embedded. Promotions exist to be clicked through, so this breaks the product's main action.

## Decision

### One frame for every view

`PromotionFrame` (`components/promotion-frame.tsx`) is the only way promotion content reaches the page. The reading pane, the immersive reader and the studio preview all use it, so a designer previews exactly what a reader will get. It renders:

```html
<iframe
	sandbox="allow-popups allow-popups-to-escape-sandbox"
	referrerpolicy="no-referrer"
	srcdoc="…"
></iframe>
```

and the framed document (`promotionDocument` in `lib/promotion-document.ts`) sets `<base target="_blank">`, so every link opens in a new tab. The sandbox string is `promotionFrameSandbox` in the same file, and `lib/promotion-document.test.ts` fails if a flag is added or removed.

What stays blocked:

- **No `allow-scripts`.** Promotion content cannot execute code.
- **No `allow-same-origin`.** The content has an opaque origin: no access to the app's cookies, storage or DOM. In particular the Clerk session and the Convex auth token, which live in the app's cookies and JavaScript memory, are out of its reach. `e2e/studio.spec.ts` checks from the page that the preview's document can't be reached across the boundary.
- **No `allow-forms`, `allow-top-navigation`, `allow-modals` or `allow-downloads`.**
- A Content-Security-Policy `<meta>` inside the document as defence in depth: `default-src 'none'`, inline styles only, images over `https:` or `data:`, fonts from `data:` only, `form-action 'none'`. With no `connect-src`, nothing in the frame can make requests that might carry data out.
- `referrerpolicy="no-referrer"`: the app's URLs, which carry delivery and template IDs, are not sent to image hosts.

What the two added flags allow:

- `allow-popups`: a link the reader clicks may open a new tab. Without scripts, content cannot open one by itself.
- `allow-popups-to-escape-sandbox`: that new tab is an ordinary tab. Without it the destination site would inherit the sandbox and load with scripts disabled, which breaks nearly every site.

### The studio preview

The preview shows the designer's working draft, before anything is published. It is debounced (the frame reloads once typing pauses, `components/studio/use-live-preview.ts`) and an update that is overtaken is cancelled and never shown (`lib/latest-runner.ts`), so a slow result can't replace a newer one. Tailwind compilation (issue #43) runs in that same step.

The width presets change the width of the frame's container, never a zoom, so the promotion's own media and container queries respond as they will for a reader. Pane matches the reading pane's frame exactly (`paneFrameWidth`, measured by `e2e/inbox.spec.ts`).

Drafts are visible only to members of the owning publisher. An unsanitized draft in the preview is therefore seen only by its own team, and the frame contains it exactly as it contains a published promotion.

### Where sanitizing happens

The frame contains content; it does not clean it. The sanitizer (issue #44) is the other half of the boundary:

- It runs on the server, in a Convex Node action with a shared policy module: an allowlist of tags, attributes and protocols, with scripts, event handlers, forms, nested iframes, `@import` and remote fonts removed and links limited to `https:`.
- Only its output is stored as a published artifact, and readers are only ever sent stored artifacts. Nothing unsanitized reaches a reader's frame.
- The preview runs the same policy once it exists, so what a designer sees is what a reader gets, including anything the sanitizer removed.

Until #44 lands, `promotionDocument` is given only reviewed sample content (the seed) or a publisher's own draft in its own studio.

## The path to a separate content origin

The sandbox gives promotion content an opaque origin inside the app's page. That is enough for static HTML and CSS, but it leaves the content one browser bug away from the app's origin, and it rules out scripted content: a script running inside the app's page can only be kept from the app by an opaque origin, and the browser treats `allow-scripts` with `allow-same-origin` as no sandbox at all.

The planned next step (Phase 7, hardening) is to serve artifacts from a separate, cookieless origin, for example `https://content.<app domain>/a/<artifact hash>`:

1. Published artifacts are immutable and identical for every recipient, so they can be static files addressed by content hash, with no cookies, no auth and long cache lifetimes.
2. `PromotionFrame` switches from `srcdoc` to `src` pointing at that origin, keeping the same sandbox flags. Every view changes with it, because there is only one frame.
3. The content origin sends the CSP as a response header instead of a `<meta>` tag, and `frame-ancestors` limited to the app's origin.
4. The studio preview keeps `srcdoc` for unpublished drafts, which have no artifact yet; it already runs with no same-origin access.

That move is a prerequisite for any scripted content (Phase 11). It is not needed for Phases 4 to 6, which render static, sanitized HTML and CSS only.

## Consequences

- The destination of a link is an arbitrary external site, as with a link in any email. Limiting links to `https:` and warning about deceptive ones is the sanitizer's and moderation's job (Phases 4 and 6).
- The frame cannot report its content height without scripts, so it fills its container and scrolls internally.
- Every reload of the preview replaces the frame's document, so its scroll position resets after an edit. Accepted for now: the debounce keeps reloads to one per pause.
- Changing the sandbox flags, the CSP or the frame component is a change to this decision and needs an update here.
