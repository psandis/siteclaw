# Changelog

All notable changes to this project are documented here. Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), versioning follows [Semantic Versioning](https://semver.org/).

## [0.2.4] - 2026-12-07

### Changed
- Dependencies updated to their latest versions: lighthouse 13.7.0, vite 8.4.1, vitest 5.1.2, biome 2.6.10 and @types/node 26.6.11. This also clears the one known low-severity vulnerability reported by `pnpm audit`.
- README: the `SKILL.md` example shows version 0.2.4.

## [0.2.3] - 2026-11-21

### Fixed
- Render-blocking resources were never recorded: Lighthouse 13 replaced the `render-blocking-resources` audit with `render-blocking-insight`, so every run stored an empty list and `correlate` could never find a shared resource. Runs recorded before this version have no render-blocking data; re-run `check` to populate it.
- The default `uses-optimized-images` opportunity no longer exists in Lighthouse 13 and was silently skipped; replaced by `image-delivery-insight`. Opportunity savings are now read from insight audits too, and show bytes as well as milliseconds.
- Mobile and desktop runs were mixed: `list` and `correlate` used the newest run per site regardless of device, and the `history` trend could compare a desktop score against a mobile one. All three are now per device.
- `correlate` could list the same site twice for one resource.
- Diagnosis reported "No single dominant bottleneck" when Total Blocking Time was poor but no third-party origin was reported; it now attributes this to the site's own JavaScript.
- Diagnosis blamed the first third-party origin in Lighthouse's list rather than explicitly the one with the most main-thread time.
- A server response time Lighthouse could not measure was stored as 0ms and rated as a fast server; it is now stored as `null`, printed as `unavailable`, and excluded from the diagnosis. A measured 0ms (sub-millisecond response) is still treated as real.
- A malformed `siteclaw.config.json` crashed with a raw stack trace instead of a clean error.

### Changed
- `list` shows a device column (one row per site per device).
- `history` groups runs per device, each with its own trend; `--device mobile|desktop` limits it to one. JSON output is now `{ site, devices: [{ device, runs, trend }] }`.
- `correlate` compares per device; `--device mobile|desktop` limits it to one. JSON entries now include `device`.
- `--version` is read from `package.json` instead of being duplicated in source.
- Dependencies updated: lighthouse 13.6.0, better-sqlite3 13.2.0, chrome-launcher 1.2.3, commander 15.1.0, and dev tooling (biome, vitest, vite, tsx).
- `better-sqlite3` removed from pnpm's `onlyBuiltDependencies`: version 13 ships prebuilt binaries, and forcing a source build failed on machines without `node-gyp`.
- `engines` field added to `package.json` (Node 22+).
- README: Chrome listed as a requirement, per-device output documented, test files listed.
- Lighthouse audit details are read through small runtime-checked helpers instead of `any` casts, so a shape change in a future Lighthouse version degrades to empty values instead of crashing.
- `biome.json` added, matching the existing code style (2-space indent, double quotes, 120 columns); Markdown is excluded so code examples in the docs are not reformatted. `pnpm lint` now passes with no errors or warnings.

### Removed
- Unused `findSite` helper.

## [0.2.2] - 2026-09-17

### Added
- `check` now synthesizes a one-line `Diagnosis` instead of leaving the reader to interpret a flat list of metrics: root-cause priority is server response time (TTFB) first (a slow server delays everything downstream), then main-thread blocking from third-party scripts (30%-weighted in Lighthouse's own score) when a heavy third party is present, then a client-side LCP delay when the server itself is fast. Includes general research context on load-time impact on conversion/bounce rate (Google/Akamai-SOASTA; Deloitte/Google 2020), clearly framed as industry findings rather than a per-site prediction, shown only when something is genuinely poor.
- TTFB is now rated good/needs improvement/poor using web.dev's published thresholds (≤800ms / ≤1800ms / above).

## [0.2.1] - 2026-09-17

### Added
- Diagnostics: server response time (TTFB), unnecessary legacy JavaScript (old-browser polyfills/transforms), duplicated JavaScript modules, and count of requests still on HTTP/1.1 instead of HTTP/2+.
- `--device <mobile|desktop|both>` on `check` — Lighthouse's two real device presets, run and reported separately (or both at once). History/comparison is scoped per device.

## [0.2.0] - 2026-09-17

### Added
- `check` now reports all six Lighthouse performance metrics (First Contentful Paint, Largest Contentful Paint, Speed Index, Time to Interactive, Total Blocking Time, Cumulative Layout Shift), rated good/needs improvement/poor against Google's published Core Web Vitals thresholds.
- Diagnostics section: DOM element count, network request count and transfer size, named third-party origin impact (main-thread time, transfer size).
- Security checks: HTTPS, HSTS header, and CSP-against-XSS, from Lighthouse's `best-practices` category run alongside `performance`.
- `check` shows a comparison against the site's own immediately preceding run (score and LCP delta), skipping the metric diff rather than showing a misleading number when the previous run predates this schema.
- `check` now accepts a bare domain (`www.example.com`) in addition to a full URL or a configured site name.
- Opportunity output includes Lighthouse's full fix description, not just the audit title.
- CLI errors print a clean message and exit 1 instead of a raw Node stack trace.
- `--json` flag on all commands.
- MIT `LICENSE`.

### Changed
- README restructured to match the openclaw family layout (What It Does / Requirements / Install / Quick Start / CLI / Configuration / Agent Integration / Testing / Tech Stack / Related / License), with real captured command output throughout.

## [0.1.1] - 2026-09-16

### Fixed
- The published npm package shipped raw `src/`/`tests/` TypeScript instead of the compiled `dist/`, so the installed `siteclaw` binary didn't exist. Added a `files` field and a `prepublishOnly` build step.

## [0.1.0] - 2026-09-16

### Added
- Initial CLI: `check`, `list`, `history`, `correlate`, backed by Lighthouse and a local SQLite history store.
- `sites.json` for the tracked site portfolio, `siteclaw.config.json` for `dbPath`/`sitesPath`/`opportunityAudits` overrides.
