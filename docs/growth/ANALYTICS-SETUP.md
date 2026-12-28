# Playora analytics event bridge

The public app now emits these vendor-neutral events through `trackPlayoraEvent`:

- `page_view`
- `game_start` (with `game_id`)
- `game_complete` (with `game_id`)
- `game_restart` (with `game_id`)
- `share_click` (with optional `game_id`)
- `install_prompt`
- `install_result` (with `result: accepted|dismissed`)
- `daily_challenge_complete` (with `game_id`)

## Important: collection is not active by default

The bridge forwards events only if the page already has a Google Tag Manager `dataLayer` or a Google Analytics `gtag` function. The repository does not include a measurement ID or load an analytics vendor, so no central visitor or event reporting is active yet. This is intentional: do not silently introduce third-party tracking or cookies without choosing a provider and adding an appropriate privacy notice/consent flow.

## Next setup step

Choose a provider and create its property/container. For Google Analytics 4, provide the Measurement ID (format `G-XXXXXXXXXX`) and confirm the privacy/consent approach before adding the vendor loader. Keep the ID in a Vite environment variable such as `VITE_GA_MEASUREMENT_ID`; it is public configuration, not a secret. Do not put API secrets in client-side environment variables.

## Event payload limits

The bridge sends only event names, game identifiers and install prompt outcomes. It intentionally excludes player display names, scores, raw input, email addresses and persistent user identifiers. The local `Games started` counter remains browser-local and is not a visitor metric.
