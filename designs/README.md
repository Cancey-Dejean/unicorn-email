# Designs

Design work for Unicorn Email, built with React and shadcn/ui so it is as close to the real app as possible. Nothing here is imported by the app itself.

> **Being rebuilt.** The signed-off screens are being rebuilt in React as step 2 of the Next.js migration ([issue 112](https://github.com/Cancey-Dejean/unicorn-email/issues/112)); until then this folder holds only the registry and the mock data. The originals are in `main`'s history.

## Viewing

```sh
vp run dev
```

Open <http://localhost:41873/design>. Each design renders full-screen at `/design/<group>/<option>` with a small switcher at the bottom.

The index lists every planned screen group with its persona (shared, subscriber, designer, admin) and status, and filters by persona.

| Status        | Meaning                                                     |
| ------------- | ----------------------------------------------------------- |
| Planned       | No designs yet                                              |
| Awaiting pick | Three options built, waiting for the product owner's choice |
| Reviewed      | Pick made and built                                         |
| Approved      | Signed off at the end of the design phase                   |

Persona, status and the list of options for each group live in `registry.ts`; update it whenever a group moves forward.

## Layout

```text
designs/
  registry.ts            # every group and option, with Mobbin references
  mock/                  # typed mock data
    promotions/          # sample promotion sources and compiled CSS
  01-overall-direction/
    option-1.tsx         # the three options
    option-2.tsx
    option-3.tsx
    chosen.tsx           # the product owner's pick, once made
    parts/               # pieces shared between options in this group
```

## Mock data and sample promotions

`mock/data.ts` exports typed publishers, promotions and deliveries. Deliveries cover unread, favorite, archived and long-content cases.

`mock/promotions/` holds six sample promotions as a designer would author them: three in plain CSS and three in Tailwind. The app never loads Tailwind inside a promotion, so Tailwind samples are compiled to plain CSS ahead of time, as the publish pipeline will do. After editing a Tailwind sample, run:

```sh
vp run compile:promotions
```

Every promotion renders through `PromotionFrame` (`components/promotion-frame.tsx`), the sandboxed iframe the real app will use. Preview all six at mobile, pane, tablet and full widths at `/design/promotions`.

## Adding a screen group

Follow the design gate in [`docs/PLAN.md`](../docs/PLAN.md#design-gate-applies-to-all-ui-work):

1. Research the screen group with the Mobbin MCP.
2. Check [shadcn/ui blocks](https://ui.shadcn.com/blocks) for one that fits the screen and build on it where possible.
3. Create `designs/<nn-screen-group>/option-1.tsx`, `option-2.tsx` and `option-3.tsx`. Use shadcn/ui components from `@/components/ui` and the semantic color classes in [`docs/design/DESIGN.md`](../docs/design/DESIGN.md). Import mock data from `designs/mock`.
4. Start each file with a comment listing the Mobbin screens it draws on, and add the group to `registry.ts` with the same references.
5. After the pick, add `chosen.tsx` (if the pick is a mix) and log it in [`docs/design/references.md`](../docs/design/references.md).
