# Growth milestone 1 — implementation status

Branch: `master`
Shop Empire remains hidden from the public catalogue; its source and assets are retained.

## Implemented

- Added a vendor-neutral analytics event bridge in `src/lib/analytics.ts`.
- Instrumented page view, game start, game completion, game restart, share click and PWA install prompt/result events.
- Event payloads intentionally exclude player names, scores, raw input, email addresses and persistent identifiers.
- Added a browser-local lifetime `Games started` counter; it is not represented as a site-wide visitor count.
- Renamed the streak in the profile and daily panel to `Visit streak` so it does not imply completed gameplay.
- Added canonical URL and Open Graph/Twitter description metadata to the root page.
- Added `robots.txt` and a sitemap for the existing root URL.
- Added portal-wide Playwright smoke coverage for the three public games.
- Added a separate GitHub Actions workflow to build and smoke-test the public portal.
- Scoped the Shop Empire browser test workflow to manual dispatch while the game is hidden.

## Verification

- GitHub Actions production build passed for the commits containing the analytics, player-counter, SEO and smoke-test changes.
- A later CI attempt reached the production build successfully but failed during Playwright browser installation because the hosted `ubuntu-latest` image was not supported by the pinned Playwright version.
- The workflow was updated to use `ubuntu-24.04`, Node 22 and Playwright 1.57.0. The rerun must complete before browser smoke coverage can be called verified.
- No production deployment was triggered.

## Not yet active / remaining

- Central analytics collection is **not active**. The event bridge forwards only if a Google Tag Manager `dataLayer` or Google Analytics `gtag` has already been configured. No provider ID or third-party tracking script was added.
- A provider choice, privacy notice and suitable consent approach are still needed before enabling centralized analytics.
- The app still uses client-side game selection; dedicated crawlable URLs for each game have not yet been implemented.
- Search Console ownership verification and sitemap submission must be completed by the site owner.
- Mobile real-device performance baselines and measured retention data are still outstanding.
