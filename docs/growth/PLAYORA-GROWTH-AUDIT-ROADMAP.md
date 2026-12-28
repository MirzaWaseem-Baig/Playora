# Playora Growth Audit & Roadmap
Date: 2026-12-28
Repository: MirzaWaseem-Baig/Playora (master)

## Executive summary

Playora has a polished single-page shell and three playable, client-side mini-games. It already includes local favourites, recent games, personal bests, a daily visit streak, category filtering, sharing, and PWA installation support. The main business limitation is not a lack of features: the project currently has no measurement of acquisition, game starts, completed sessions, or returning players. Local browser state also means progress and identity do not follow a player across devices.

Recommendation: validate demand with the smallest possible instrumentation and discoverability improvements before building more games, accounts, multiplayer, or paid infrastructure. Keep Shop Empire out of the public catalogue while retaining its source.

## Audit findings

### Product and retention
- Three games are available: Number Merge, Reaction Rush, and Memory Match.
- Search, category filters, favourites, recent games, random game, sharing, fullscreen, sound and theme controls exist.
- Personal bests, player name, favourites, recent games and streak are stored in localStorage only. They are device/browser-specific and can be cleared.
- The current streak increments on a daily site visit, not on completing a game. It should be described as a visit streak or later changed to a play-based streak.
- The daily game is selected from a deterministic time-based rotation; it is not a curated daily challenge with a fixed objective, score target or reward.
- The profile's "Games tried" count was initially based on a short recent-games list, not a lifetime count; this has since been corrected to a locally persisted unique-game set.
- No account, cloud save, cross-device identity, global leaderboard, challenge URL, or server-backed competition exists. Do not promise these features in marketing.

### Acquisition and SEO
- The document title and meta description exist in index.html.
- Canonical URLs, Open Graph/Twitter metadata, robots.txt and sitemap.xml have since been added. Dedicated static game landing pages and structured data now provide crawlable content for each public game.
- The playable shell is a Vite single-page React app, supported by static, crawlable game landing pages under /games/<slug>/.
- No analytics SDK or first-party event collection was found in the app code inspected.
- There is no evidence in the repository audit that Search Console or other webmaster verification has been completed. Verify ownership and indexing manually before assuming organic search traffic is being tracked.

### Engineering and performance
- The site is a static Vite build and uses local browser storage; no backend is required for current gameplay.
- PWA manifest and service worker exist. The service worker uses a cache-first strategy for same-origin GET requests and falls back to the app shell on fetch failure. Review stale asset/update behaviour before expanding caching.
- package.json contains Phaser and React Three Fiber/Three dependencies, while the current public mini-games are implemented directly in React. Review actual imports and production bundle output before removing dependencies; Shop Empire is retained in source.
- Existing Shop Empire browser smoke workflow is scoped mainly to Shop Empire changes. A separate lightweight portal-wide smoke test would better protect the public homepage and all three games.
- No current performance budget, bundle-size check, or mobile real-device benchmark is defined in the repository.

## Priority roadmap

### P0 — Establish a trustworthy baseline
1. Add a small, privacy-conscious analytics layer with consent/notice appropriate to the chosen provider and applicable requirements. Track page view, game start, game completion, game restart, share click, and PWA install prompt outcome. Do not collect names, raw keystrokes, or unnecessary personal data.
2. Add a first-party event interface so game code does not depend directly on a vendor SDK. Keep analytics disabled cleanly if no provider/configuration is present.
3. Add a portal-wide Playwright smoke workflow: homepage renders, all three games launch, primary game interactions work, and console/page errors are absent.
4. Fix product metrics semantics: separate lifetime games started from recent games; call the existing streak a visit streak until it is earned by a completed play.
5. Record baseline mobile load, interaction responsiveness, and bundle size on a representative phone and desktop.

Success criteria: reliable counts for visitors, game starts, completions, returning visitors and game-level engagement; repeatable CI smoke test; no new paid service required for the first baseline.

### P1 — Improve search discovery and shareability
- [Implemented] robots.txt and sitemap cover only the homepage, three public games and privacy policy; sitemap entries include last-modified dates.
- [Implemented] Homepage and game landing pages have canonical URLs, index directives and social metadata.
- [Implemented] Each game has a stable landing URL with original instructions, FAQs, platform/control guidance, VideoGame and breadcrumb structured data.
- [Implemented] Homepage publishes WebSite structured data; CI validates SEO metadata, schema, FAQs, sitemap and robots availability.
- [Manual] Verify the public site in Google Search Console, submit the sitemap and monitor indexing/search queries after deployment. See docs/growth/SEARCH-CONSOLE-CHECKLIST.md.

Success criteria: each game has a stable URL that can be opened directly and shared; search/social previews are accurate; indexing can be monitored.

### P2 — Strengthen the player loop

- [Implemented] Added homepage shortcuts for recently played games and saved favourites, making return sessions faster without accounts.
- [Implemented] Added a daily challenge share action with the selected game's landing page and local challenge date, using native sharing or clipboard fallback.
1. [Partially implemented] Daily challenges now have a date-scoped completion state and a clear per-game round objective; shareable challenge results remain to be added.
2. [Partially implemented] Lifetime game starts, unique games tried, completed rounds and several milestones persist locally. Cross-device sync and personal-best-improvement achievements remain out of scope until a backend is justified.
3. [Implemented] All three games show an end-of-round summary with replay, choose-another-game and share-result actions.
4. [Partially implemented] Number Merge supports keyboard arrows; native button keyboard support remains in the other games. Visible focus styles are now consistent; continue improving screen-reader feedback.
5. [Partially implemented] CI now enforces JavaScript and CSS bundle budgets based on measured production output. Mobile layout, network loading and interaction responsiveness still need real-device measurements.

Success criteria: measurable improvement in completion rate, repeat sessions and shares, without adding accounts or a backend.

### P3 — Validate monetization only after traffic exists
1. Review current ad-network eligibility and policies at the time of application; do not place ads before approval and a clear user experience plan.
2. If eligible, test restrained placements away from active gameplay and avoid deceptive or accidental-click layouts.
3. Measure revenue per session and returning-player impact; remove placements that harm retention.
4. Consider optional cosmetic support only after players demonstrate repeat engagement.

Success criteria: monetization is based on observed traffic and retention, not assumptions. No income is guaranteed.

## Measurement definitions

- Visitor: unique visitor as defined by the selected analytics provider and its privacy model.
- Game start: a player begins a fresh game session.
- Game completion: the game reaches its defined success/end state; define this separately for each game.
- Return rate: proportion of visitors who return within a chosen window (for example, 1 day or 7 days).
- Game engagement: starts, completions and median play duration by game.
- Share rate: share actions divided by completed sessions.
- PWA install: browser-reported prompt outcome where supported; do not infer installation when the browser does not expose it.

## Guardrails

- Keep the public site static and free to host while validating demand.
- Do not add accounts, databases, multiplayer servers, paid analytics, ad SDKs, or payment flows in the first growth milestone.
- Do not claim global leaderboards, cross-device saves, or verified player counts while state is local-only.
- Do not treat page visits, local streaks, or recent-game lists as proof of active players.
- Keep Shop Empire source and assets intact but hidden from the public game catalogue until there is a validated reason to resume it.
- Do not trigger a production deployment without explicit approval.

## Recommended immediate implementation sequence

1. Build a vendor-neutral event interface and add event hooks to the homepage and game lifecycle, initially with a no-op/local development adapter.
2. Correct local profile counters and visit-streak labels so the UI does not overstate activity.
3. Add robots/sitemap/social metadata after confirming the permanent public hostname.
4. Add portal-wide browser smoke coverage.
5. Review baseline metrics before choosing the next game or monetization investment.
