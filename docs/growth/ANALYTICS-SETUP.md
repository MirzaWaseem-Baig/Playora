# Playora GA4 analytics setup

## Current implementation

Playora includes an optional Google Analytics 4 integration. It is **disabled until both** a valid Measurement ID is configured and the visitor explicitly chooses **Allow analytics**.

- Set `VITE_GA_MEASUREMENT_ID=G-XXXXXXXXXX` in the hosting provider's build environment.
- When the ID is configured, first-time visitors see an analytics preference panel.
- **Decline** stores a local rejection preference and no Google Analytics script is loaded.
- **Allow analytics** stores consent locally, then loads the GA4 script and starts sending events.
- Visitors can reopen the choice through **Privacy settings** in the footer.
- If the Measurement ID is absent or invalid, the consent panel is not shown and no GA script is loaded.

Consent is stored in the browser under `playora-analytics-consent` as `accepted` or `rejected`. Clearing browser site data resets the choice.

## Configure GA4

1. Open [Google Analytics](https://analytics.google.com/) and create an account/property for Playora if you do not already have one.
2. Create a **Web** data stream for the Playora production domain.
3. Copy the Measurement ID. It has the format `G-XXXXXXXXXX`.
4. In Render, open the Playora static site's Environment settings and add `VITE_GA_MEASUREMENT_ID` with that ID.
5. Save the setting and perform your normal manual deployment. Vite embeds this public ID at build time; it is not a secret and must not contain an API secret.
6. Test the live site: decline first and confirm no GA request is made; then reopen Privacy settings, allow analytics, and confirm events appear in GA4 Realtime.

The app source is ready, but central analytics will remain inactive until the Measurement ID is added to the Render build environment and the updated site is deployed.

## Events

- `page_view`
- `game_start` (with `game_id`)
- `game_complete` (with `game_id`)
- `game_restart` (with `game_id`)
- `share_click` (with optional `game_id`)
- `install_prompt`
- `install_result` (with `result: accepted|dismissed`)
- `daily_challenge_complete` (with `game_id`)

Only event names, game IDs and install prompt outcomes are sent. Player display names, scores, raw input, email addresses and persistent user identifiers are not included. The local Games started counter remains browser-local and is not a visitor metric.

## Privacy notes

- Analytics is optional; declining does not affect gameplay.
- The Google Analytics script is not requested before the visitor accepts.
- Google Analytics is a third-party service and may process technical information such as IP address, device/browser details and online identifiers under Google's policies. Do not describe GA4 as fully anonymous.
- Publish a privacy notice that explains Google Analytics, the purpose of collection, retention and how visitors can change their choice before enabling collection for the public.
- Review applicable privacy and cookie/consent requirements for the locations where Playora visitors are based. This implementation is a technical consent gate, not legal advice or a guarantee of legal compliance.
- Google Analytics property data-retention and advertising settings should be reviewed; advertising features are not enabled by this implementation.
