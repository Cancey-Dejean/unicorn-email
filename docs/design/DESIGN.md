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

1. **Don't add tokens.** If a design seems to need a new color, size or font, use the nearest shadcn-svelte or Tailwind default instead. Changing `theme.css` needs the product owner's say-so.
2. **Use semantic color classes in the app**: `bg-background`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-sidebar`, `bg-primary`, `bg-accent`, `text-destructive`. These switch with dark mode automatically. The HTML examples in `options/` use raw `neutral-*` classes because they run without the theme; translate them when building the Svelte screen (for example `text-neutral-500` → `text-muted-foreground`, `border-neutral-200` → `border-border`, `bg-neutral-50` → `bg-sidebar`).
3. **Accent colors come from Tailwind's default palette**, used sparingly and never as the only signal: `blue-600` for the unread dot, `amber-500` for a favorite star, `emerald-700` for the verified mark. Each is paired with text or an accessible name.
4. **Prefer a shadcn-svelte component** over a hand-built one. Add components with `pnpm dlx shadcn-svelte@latest add <name>`.
5. **Dark mode** uses the `.dark` class already wired in `src/styles/globals.css`.
6. **Motion** uses Tailwind and `tw-animate-css` defaults. Wrap non-essential animation in `motion-safe:` so it is skipped under `prefers-reduced-motion`.
7. **Promotions are the exception.** Designer-authored content inside the sandboxed frame brings its own colors and type; app chrome around it stays neutral so the promotion carries the color.

## Chosen direction

Option 1 with the icon rail of option 3 — see [`references.md`](references.md#01--overall-direction) and [`options/01-overall-direction/chosen.html`](options/01-overall-direction/chosen.html).

- **Layout:** icon rail · message list · reading pane.
- **Density:** one-line rows at `text-sm`, grouped by date.
- **Chrome:** neutral and quiet; borders over shadows.

## Component inventory

_Filled in as screens are built; finalized at design sign-off._
