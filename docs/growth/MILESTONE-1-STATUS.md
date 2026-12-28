# Playora growth implementation status

Branch: `master`
Shop Empire remains hidden from the public catalogue; its source and assets are retained.

## Milestone 1 — measurement foundation and portal protection

- Added a vendor-neutral analytics event bridge in `src/lib/analytics.ts`.
- Instrumented page view, game start, game completion, game restart, share click and PWA install prompt/result events.
- Event payloads intentionally exclude player names, scores, raw input, email addresses and persistent identifiers.
- Added a browser-local lifetime `Games started` counter; it is not represented as a site-wide visitor count.
- Renamed the streak in the profile and daily panel to `Visit streak`.
- Added canonical URL and Open Graph/Twitter metadata to the root page.
- Added `robots.txt` and a sitemap.
- Added portal-wide Playwright smoke coverage for the homepage and three public games.
- Added GitHub Actions CI for production builds and browser smoke tests.
- Scoped the Shop Empire browser test workflow to manual dispatch while the game is hidden.

## Milestone 2 — search discovery and shareable game pages

- Added standalone, crawlable landing pages for Number Merge, Reaction Rush and Memory Match under `/games/<slug>/`.
- Each landing page includes unique title/description, canonical URL, Open Graph/Twitter metadata, original instructions, game artwork and VideoGame structured data.
- Added direct launch links from each landing page to the playable app using `/?game=<id>`.
- Added direct-link initialization, browser back/forward handling, and URL cleanup when leaving a game.
- Game sharing now points to the matching descriptive landing page rather than a transient app state.
- Added internal "How to play" links from catalogue cards to each landing page.
- Expanded the XML sitemap to include all three game landing pages.
- Expanded Playwright smoke tests to open each landing page, verify SEO metadata and launch its game.


## Milestone 3 — retention and player progress

- Added a real daily completion objective tied to the rotating daily game; the daily challenge is marked complete only when that game's defined round-end condition is reached.
- Persisted the daily completion for the current local calendar day.
- Added a lifetime set of unique games tried, replacing the incorrect use of the short recent-games list for the Game Explorer milestone.
- Added a locally persisted completed-round counter and a five-round achievement.
- Added a Daily Finisher achievement and kept the visit streak clearly labeled as a visit-based streak.
- Added keyboard arrow controls and accessible labels to Number Merge's directional buttons.
- Added clear end-of-round summaries, replay, share-result and choose-another-game actions to all three games.
- Added cleanup for delayed game timers when Reaction Rush or Memory Match is reset or exited.
- Added a `daily_challenge_complete` event to the vendor-neutral analytics bridge.
- Directly opened game URLs now count as starts and unique games tried, just like catalogue launches.
- Expanded browser smoke coverage for keyboard play, direct-link progress, lifetime milestones, Reaction Rush's completion summary and post-round actions.
- Added CI bundle budgets: JavaScript 300 KiB raw / 100 KiB gzip; CSS 75 KiB raw / 20 KiB gzip. Initial measured build was about 252 KiB JS / 78 KiB gzip and 58 KiB CSS / 12 KiB gzip.
- Added consistent visible keyboard focus styles across links and controls.

## Verification

- GitHub Actions run `52284463629` completed successfully: production build, Chromium installation and portal smoke tests passed.
- GitHub Actions run `52285032508` completed successfully: production build and expanded landing-page/direct-launch smoke tests passed.
- GitHub Actions run `52285131349` completed successfully for the final navigation/URL-synchronization change: production build and expanded browser smoke tests passed.
- GitHub Actions run `52288163894` completed successfully on the retention milestone code: production build, JavaScript/CSS bundle budgets and expanded browser smoke tests all passed.
- No production deployment was triggered.

## Not yet active / remaining

- Central analytics collection is **not active**. The event bridge forwards only if a Google Tag Manager `dataLayer` or Google Analytics `gtag` has already been configured. No provider ID or third-party tracking script was added.
- A provider choice, privacy notice and suitable consent approach are still needed before enabling centralized analytics.
- Search Console ownership verification and sitemap submission must be completed by the site owner.
- Mobile real-device performance baselines and measured retention data are still outstanding.
- The game landing pages improve crawlable content and sharing, but search indexing and traffic gains are not guaranteed.
- No production deployment has been triggered; the site owner must deploy the latest `master` commit manually.


## Milestone 4 — discovery and lightweight social loop

- Added a "Recently played" shelf so returning players can jump back into a game without searching the catalogue.
- Added a "Your favourites" shelf so saved games are surfaced on the homepage.
- Added a daily challenge share action with the objective, selected game landing page and local challenge date; uses native share where available and clipboard fallback otherwise.
- Kept all player data local; introduced no accounts, backend or paid services, and did not enable central analytics collection.
- Expanded portal smoke coverage to check that the daily challenge share action is present.
- Production build and browser smoke verification are pending the GitHub Actions run for this commit.

## Remaining growth work

- Validate mobile layout and interaction performance on physical devices.
- Configure privacy-appropriate analytics only after owner approval and required notice/consent decisions.
- Observe actual traffic and retention before investing in server-backed competition or monetization.
- Search Console verification and sitemap submission remain owner actions.


## Growth Milestone 5 — SEO and discoverability

- Improved all three static game landing pages with indexing directives, Open Graph image alt text, complete Twitter image/title/description metadata, VideoGame and BreadcrumbList JSON-LD, original FAQs, device/control guidance and internal links to the public catalogue.
- Added WebSite JSON-LD to the homepage and index directives.
- Added last-modified dates to the sitemap while keeping it limited to the homepage, three public games and privacy policy. Shop Empire remains excluded.
- Expanded Playwright smoke coverage for robots.txt, sitemap.xml, game metadata, social preview images, structured data and FAQs.
- Added `docs/growth/SEARCH-CONSOLE-CHECKLIST.md` for the owner-run verification and sitemap submission steps.
- Google Search Console verification/submission is still a manual step and has not been completed by this code change. Production deployment has not been triggered.
