# ADR-002: Promotion frame sandbox

- **Status:** Accepted, 2026-10-10
- **Context:** issue #16; trust model in [PLAN.md](../PLAN.md#trust-model)

## Context

Designer-authored HTML and CSS is untrusted. The plan called for rendering it in `<iframe sandbox="" srcdoc>`: no scripts, opaque origin.

Building the frame showed a problem with a completely empty sandbox. Links still work, but with no popup permission a clicked link navigates the frame itself. The promotion is replaced inside the reading pane by the destination site, or by a blank frame when that site refuses to be embedded. Promotions exist to be clicked through, so this breaks the product's main action.

## Decision

`PromotionFrame` (`src/lib/components/promotion-frame.svelte`) uses:

```html
<iframe
	sandbox="allow-popups allow-popups-to-escape-sandbox"
	referrerpolicy="no-referrer"
	srcdoc="…"
></iframe>
```

and the framed document sets `<base target="_blank">`, so every link opens in a new tab.

What stays blocked, unchanged from the plan:

- **No `allow-scripts`.** Promotion content cannot execute code.
- **No `allow-same-origin`.** The content has an opaque origin: no access to the app's cookies, storage or DOM.
- **No `allow-forms`, `allow-top-navigation`, `allow-modals` or `allow-downloads`.**
- A Content-Security-Policy `<meta>` inside the document as defence in depth: `default-src 'none'`, inline styles only, images over `https:` or `data:`, fonts from `data:` only, `form-action 'none'`.

What the two added flags allow:

- `allow-popups`: a link the reader clicks may open a new tab. Without scripts, content cannot open one by itself.
- `allow-popups-to-escape-sandbox`: that new tab is an ordinary tab. Without it the destination site would inherit the sandbox and load with scripts disabled, which breaks nearly every site.

## Consequences

- The destination of a link is an arbitrary external site, as with a link in any email. Limiting links to `https:` and warning about deceptive ones is the sanitizer's and moderation's job (Phases 4 and 6).
- `promotionDocument` does not sanitize. Until the Phase 4 sanitizer exists, only reviewed sample content may be passed to the frame.
- The frame cannot report its content height without scripts, so it fills its container and scrolls internally.
- Moving promotions to a separate cookieless origin (Phase 7) is still planned and is unaffected by this decision.
