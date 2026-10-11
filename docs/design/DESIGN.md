# Email Mark design foundations

Email Mark uses [shadcn-svelte](https://shadcn-svelte.com/) on Tailwind CSS v4 **as-is**. There are no custom color tokens, type scale or spacing scale to maintain.

## What we use

| Concern                                | Source                                          | Where                                      |
| -------------------------------------- | ----------------------------------------------- | ------------------------------------------ |
| Colors, light and dark                 | shadcn-svelte `neutral` theme                   | `src/styles/theme.css` (already installed) |
| Radius                                 | shadcn-svelte `--radius`                        | `src/styles/theme.css`                     |
| Type scale, font weights, line heights | Tailwind defaults (`text-sm`, `text-base`, …)   | —                                          |
| Spacing and sizing                     | Tailwind defaults (`p-4`, `gap-2`, `size-9`, …) | —                                          |
| Font family                            | Tailwind default `font-sans`                    | —                                          |
| Components                             | shadcn-svelte primitives                        | `src/lib/components/ui`                    |
| Icons                                  | `@lucide/svelte`                                | —                                          |
| Focus ring, hover and disabled states  | shadcn-svelte component defaults                | —                                          |

## Rules

1. **Don't add tokens.** If a design seems to need a new color, size or font, use the nearest shadcn-svelte or Tailwind default instead. Changing `theme.css` needs the product owner's say-so. One value differs from stock shadcn: light-mode `--muted-foreground` is `oklch(0.52 0 0)` instead of `0.556`, approved by the owner in the review pass so muted text reaches 4.5:1 on `bg-muted` and `bg-accent`.
2. **Use semantic color classes** in designs and in the app: `bg-background`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-sidebar`, `bg-primary`, `bg-accent`, `text-destructive`. These switch with dark mode automatically. Avoid raw `neutral-*` classes for app chrome.
3. **Accent colors come from Tailwind's default palette**, used sparingly and never as the only signal: `blue-600` for the unread dot, `amber-500` for a favorite star, `emerald-700` for the verified mark. Each is paired with text or an accessible name.
4. **Start from a shadcn-svelte block, then a component, then hand-built — in that order.** Before designing a screen, check [shadcn-svelte blocks](https://www.shadcn-svelte.com/blocks) for one that fits and build on it. Add blocks and components with `pnpm dlx shadcn-svelte@latest add <name>`.
5. **Dark mode** uses the `.dark` class already wired in `src/styles/globals.css`.
6. **Motion** uses Tailwind and `tw-animate-css` defaults. Wrap non-essential animation in `motion-safe:` so it is skipped under `prefers-reduced-motion`. `globals.css` also cuts every animation and transition to near zero under reduced motion, which covers the shadcn-svelte components.
7. **Promotions are the exception.** Designer-authored content inside the sandboxed frame brings its own colors and type; app chrome around it stays neutral so the promotion carries the color.
8. **Accent text needs a dark partner.** `text-emerald-700`, `text-amber-700` and `text-blue-700` are always written with `dark:text-…-400`; the 700 shades fail contrast on the dark background.

## Blocks in use

| Block                                                  | What we use it for                                                                                                                                             | Files                                                                                                                                                                                           |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`dashboard-01`](https://www.shadcn-svelte.com/blocks) | The app shell: collapsible sidebar, header and inset layout. Its cards, chart and data table are the starting point for the studio dashboard and list screens. | `src/lib/components/app-sidebar.svelte`, `nav-*.svelte`, `site-header.svelte`, `section-cards.svelte`, `chart-area-interactive.svelte`, `data-table*.svelte`; reference page at `/dashboard-01` |

Changes made to the block for Email Mark: navigation and user data replaced with subscriber placeholders; the "Quick Create" and mail buttons removed from the sidebar (Email Mark has no compose); sidebar collapses to icons instead of off-canvas; header takes a title and action slot.

## Chosen direction

Option 1 with the icon rail of option 3 — see [`references.md`](references.md#01--overall-direction) and [`designs/01-overall-direction/chosen.svelte`](../../designs/01-overall-direction/chosen.svelte).

- **Layout:** the `dashboard-01` shell (collapsible icon sidebar, header, inset content). The inbox is a full-width table with bulk actions; a promotion opens in a side sheet (see 02 in `references.md`).
- **Density:** one-line rows at `text-sm`.
- **Chrome:** neutral and quiet; borders over shadows.
- **Keep screens sparse.** Show little at once: one slim bar, the main content as the dominant element, and secondary things (settings, checks, history, details) one click away in a popover, menu or sheet rather than in permanent panels. Set by the owner when picking the editor design (07 in `references.md`).

## Component inventory

_Filled in as screens are built; finalized at design sign-off._
