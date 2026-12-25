# Supply-chain review of interactive promotions

- **For:** the supply-chain release gate of issue [#77](https://github.com/Cancey-Dejean/unicorn-email/issues/77), and whoever reviews it
- **Written:** 2026-11-30, at `main` 5bbbae8. Facts brought up to date on 2026-12-24, at `main` 80efae9
- **Threat:** [T9, a compromised dependency or build](threat-model-interactive-promotions.md#t9-a-compromised-dependency-or-build-tampering-supply-chain)
- **Status:** Not reviewed yet. Interactive promotions stay off (the `interactivePromotions` flag) until the sign-off below is complete.

## What this review is for

The only code that runs in an interactive promotion's frame is our runtime, built once in CI and served by its hash. If anything that goes into that bundle, or into the frames server that serves it, is malicious, it runs in every reader's frame. This review checks two things. First, that what goes in is what we think it is. Second, that the build would refuse anything else.

It is a record, not a one-off: every new component library, and every change to the build below, adds a dated entry under "Changes since".

## What goes into the bundle

The runtime that ships is `lib/interactive/runtime/index.ts`, compiled by `scripts/bundle-runtime.ts` into one minified script (46,718 bytes, SHA-256 `8546b9ba…50a16d`, recorded in `lib/interactive/bundle.json`).

**No third-party package is in it.** Every module it imports is our own:

| Part                         | Files                                                                                                                           |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Entry, lockdown, mount, host | `lib/interactive/runtime/index.ts`, `lockdown.ts`, `mount.ts`, `host.ts`, `preview.ts`                                          |
| Components                   | `lib/interactive/runtime/components.ts`, `countdown.ts`, `carousel.ts`, `accordion.ts`, `tabs.ts`, `quiz.ts`, `before-after.ts` |
| Registry data                | `lib/interactive/registry.ts`                                                                                                   |
| Bridge schema                | `lib/interactive/bridge.ts`                                                                                                     |
| Manifest and prop checks     | `convex/lib/interactive/manifest.ts`, `props.ts`, `convex/lib/sanitize/urls.ts`, `policy.ts`                                    |

The fixtures (`fixtures.ts`, `hostile.ts`, `test-entry.ts`, `registry.fixture.ts`) are only in the test runtime and never in the bundle that ships.

### Component libraries

| Component    | Version | Libraries | Code reviewed                                                                              |
| ------------ | ------- | --------- | ------------------------------------------------------------------------------------------ |
| countdown    | 1.0.0   | none      | Cancey Dejean, 2026-11-29, [#278](https://github.com/Cancey-Dejean/unicorn-email/pull/278) |
| carousel     | 1.0.0   | none      | Cancey Dejean, 2026-11-29, [#279](https://github.com/Cancey-Dejean/unicorn-email/pull/279) |
| accordion    | 1.0.0   | none      | Cancey Dejean, 2026-11-29, [#281](https://github.com/Cancey-Dejean/unicorn-email/pull/281) |
| tabs         | 1.0.0   | none      | Cancey Dejean, 2026-12-24, [#312](https://github.com/Cancey-Dejean/unicorn-email/pull/312) |
| quiz         | 1.0.0   | none      | Cancey Dejean, 2026-12-24, [#312](https://github.com/Cancey-Dejean/unicorn-email/pull/312) |
| before-after | 1.0.0   | none      | Cancey Dejean, 2026-12-24, [#312](https://github.com/Cancey-Dejean/unicorn-email/pull/312) |

A library added later is pinned in its registry entry to an exact version and the lockfile's integrity hash, and `package.json` must pin the same version with no range. That is a new entry in "Changes since", with its code reviewed at that version.

## What builds it

These tools see the runtime's source and write the bundle. A malicious version of any of them could put code in the bundle.

| Tool                             | Version                                         | Where it's pinned                      |
| -------------------------------- | ----------------------------------------------- | -------------------------------------- |
| Bun                              | 1.4.4                                           | `packageManager` in `package.json`     |
| Vite (Vite+ core, with Rolldown) | `@voidzero-dev/vite-plus-core` 1.3.0, as `vite` | `package.json` override and `bun.lock` |
| Vite+                            | 1.9.0                                           | `package.json` and `bun.lock`          |
| `setup-vp` action                | v1.23.1, commit `18364cd6`                      | `.github/workflows/ci.yml`             |
| `checkout` action                | v7.0.1, commit `3d3c42e5`                       | `.github/workflows/ci.yml`             |

`scripts/build-frames.ts` builds the frames server with the same Vite, into Vercel Build Output, with every import bundled (`noExternal`). It imports only Node's built-ins and our own code (`lib/interactive/frames/`, and from `convex/lib/` the asset path, frame-ancestors and link-signing helpers), and inlines the recorded bundle.

## What stops a change getting in

- **The hash.** CI's "Interactive runtime bundle" job rebuilds the runtime and fails if its SHA-256 isn't the one in `lib/interactive/bundle.json`. So a change to the runtime, a component, or any build tool that changes the output fails CI until someone rebuilds locally and commits the new record, where the change is reviewed. The CSP allows only that hash, and `build-frames.ts` refuses a runtime that isn't the recorded one.
- **The lockfile.** CI installs with `--frozen-lockfile` and no cache, and checks each registry library's version and integrity against `bun.lock` and `package.json`.
- **Offline, with nothing to steal.** The build runs in an empty network namespace (CI proves it can't reach npm first), in a job with `permissions: {}`, no secrets, and no checkout credentials.
- **Forbidden code.** The build fails if the bundle contains `eval(`, `new Function`, `Function(`, `import(` or a string timer, and the registry's own rules are checked (`lib/interactive/build-checks.ts`).
- **Actions by commit.** Every action in the workflow is pinned to a commit SHA. Dependabot proposes updates for packages and actions weekly, and each is a reviewed pull request. An update that changes the bundle fails the hash check until it's rebuilt and reviewed.
- **No per-promotion build.** Designer input never reaches a build tool.

## Questions for the reviewer

We'd like a view on each of these, as well as the checks below.

1. **The deploy job.** `deploy-frames` runs `npx --yes vercel@68.0.0 deploy --prebuilt`, with the Vercel token in its environment. The version is exact, but npx fetches it without our lockfile's integrity check. It uploads the prebuilt output unchanged and builds nothing, but a malicious CLI with the token could deploy something else to the frames project. Should it be installed from the lockfile, or checked against a known integrity first?
2. **Build tools updated by Dependabot.** A Vite+ update merged without a rebuild fails CI. One merged with a rebuild changes the recorded hash, and a reviewer sees only a new hash, not what in the bundle changed. Should a bundle change come with a diff of the readable bundle?
3. **Reproducibility.** Does the same commit build the same hash on another machine (macOS and Linux)? If not, a mismatch is noise, and noise gets waved through.
4. **The frames server's own hash.** The bundle is pinned by hash, but the frames server's Build Output isn't recorded anywhere. Should it be?

## Checks to make and sign off

The reviewer checks each item at the commit named above, or a later one they name, and initials it.

- [ ] The shipped bundle imports no third-party package. Checked by reading the bundle's imports, or by building with no `node_modules` except the build tools.
- [ ] Each component's code was reviewed at the version in its registry entry, and no component reads configuration from the DOM, evaluates strings, or sets `innerHTML` from a prop other than `richText`, which the server sanitizes before storing it.
- [ ] A clean checkout, `vp install --frozen-lockfile`, then `bun scripts/build-interactive.ts --check` passes, and the hash matches `lib/interactive/bundle.json`.
- [ ] The versions in "What builds it" match `bun.lock`, `package.json` and the workflow.
- [ ] The CI job is offline, has no secrets and has `permissions: {}`, as the workflow says.
- [ ] Every action in `.github/workflows/ci.yml` is pinned to a full commit SHA.
- [ ] The frames server's Build Output contains no package outside our own code and Node's built-ins.
- [ ] The questions above are answered, and any change they lead to is made or has an issue.

**Signed off by:** _name_, _date_, at commit _sha_

## Evidence gathered

Checks run for the reviewer on 2026-12-24, at `main` 80efae9. This is not the sign-off: the boxes above stay empty until the reviewer has looked.

| Check                                         | Result                                                                                                                                                                                                                   |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| No third-party package in the bundle          | **Holds.** The build's module list is 18 files, all under `lib/interactive/` and `convex/lib/`, with no external imports.                                                                                                |
| Components' code                              | **Holds, as reworded.** All six reviews are recorded in the registry. None reads configuration from the DOM or evaluates a string. Only `accordion.ts` and `tabs.ts` set `innerHTML`, from a `richText` prop: see below. |
| Clean checkout and hash                       | **Holds.** A new clone, a frozen install and `--check` pass on macOS, with the recorded hash.                                                                                                                            |
| Versions match                                | **Holds now.** Vite+ and `setup-vp` had moved on since this was written, and the table above is corrected.                                                                                                               |
| CI job offline, no secrets, `permissions: {}` | **Holds.** Read in the workflow. The job passed on this commit, and it fails if it can reach npm.                                                                                                                        |
| Actions pinned to full SHAs                   | **Holds.** All four are, and each SHA is the one GitHub gives for the version in its comment.                                                                                                                            |
| Frames server's output                        | **Holds.** One file with no import statements and nothing from `node_modules`.                                                                                                                                           |

**The `innerHTML` line.** The accordion's and tabs' `body` is a `richText` prop. The server puts it through the promotion sanitizer before storing it, and the component parses it in an inert template. [ADR-004](../adr/004-interactive-promotions.md) allows this, and the T2 tests attack it. The check first ruled out `innerHTML` from any prop; the owner had it reworded on 2026-12-24 to allow sanitized rich text.

**Question 3, reproducibility.** The same commit gives the same hash on macOS (this check) and Linux (CI).

**The deploy job hasn't been deploying.** On this commit `deploy-frames` passed by skipping, because the repository has no `VERCEL_TOKEN` secret. So CI hasn't put this bundle on the frames server. Find out what that server is running before turning interactive promotions on. Question 1 is best settled before the token is added.

## Changes since

- **2026-12-24:** `tabs@1.0.0` added (`lib/interactive/runtime/tabs.ts`), our own code with no libraries. The bundle is now 31,932 bytes, SHA-256 `965fb6ec…5b4771`. The owner reviewed and approved its code on 2026-12-24 ([#312](https://github.com/Cancey-Dejean/unicorn-email/pull/312)).
- **2026-12-24:** `quiz@1.0.0` added (`lib/interactive/runtime/quiz.ts`), our own code with no libraries. The bundle is now 40,953 bytes, SHA-256 `29d8d921…aff0c3`. The owner reviewed and approved its code on 2026-12-24 ([#312](https://github.com/Cancey-Dejean/unicorn-email/pull/312)).
- **2026-12-24:** `before-after@1.0.0` added (`lib/interactive/runtime/before-after.ts`), our own code with no libraries. The bundle is now 46,748 bytes, SHA-256 `871a04fa…b7e8d8`. The owner reviewed and approved its code on 2026-12-24 ([#312](https://github.com/Cancey-Dejean/unicorn-email/pull/312)).
- **2026-12-24:** the owner's reviews of `tabs@1.0.0`, `quiz@1.0.0` and `before-after@1.0.0` recorded in the registry. No component's code changed, only comments, but the bundle holds the registry, so it is now 46,718 bytes, SHA-256 `8546b9ba…50a16d`.
