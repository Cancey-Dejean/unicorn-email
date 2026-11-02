# Privacy policy: what's left

The policy's text lives in [`components/privacy/policy-sections.tsx`](../components/privacy/policy-sections.tsx), and the app shows it at `/privacy`. It's the one copy, written from what the code does, so change it whenever what the app holds or who sees it changes.

**It's a draft, not in force and not legal advice.** The page says so until all of this is done (#193):

- [ ] Fill in the marked blanks: the legal name and address, privacy contact, last-updated date, minimum age, and how people hear about big changes.
- [ ] Have a lawyer review it for the places Email Mark will operate. That includes the legal bases, any EU or UK representative, the services' locations and transfer safeguards, rights by region, limits for inactive accounts, and whether the line at sign-up is enough.
- [ ] Settle the name: the product is "Email Mark", but the domain is `unicornemail.com`.
- [ ] Confirm on the live site that Sentry sets no cookies (`docs/production.md`).
- [ ] Take out the Draft notice in `app/(public)/privacy/page.tsx`.
