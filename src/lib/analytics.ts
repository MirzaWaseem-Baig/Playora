export type PlayoraEventName = 'page_view' | 'game_start' | 'game_complete' | 'game_restart' | 'share_click' | 'install_prompt' | 'install_result' | 'daily_challenge_complete';

type PlayoraEvent = {
  event: PlayoraEventName;
  game_id?: 'merge' | 'reaction' | 'memory';
  result?: 'accepted' | 'dismissed';
};

declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown>>;
    gtag?: (...args: unknown[]) => void;
  }
}

const measurementId = import.meta.env.VITE_GA_MEASUREMENT_ID?.trim() || '';
const validMeasurementId = /^G-[A-Z0-9]+$/i.test(measurementId);
let analyticsEnabled = false;
let scriptRequested = false;

export const isGoogleAnalyticsConfigured = validMeasurementId;

/**
 * Loads GA4 only after the visitor explicitly accepts analytics.
 * The Measurement ID is public site configuration, never a secret.
 */
export function enableGoogleAnalytics(): boolean {
  if (typeof window === 'undefined' || !validMeasurementId) return false;
  if (!analyticsEnabled) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function (...args: unknown[]) {
      window.dataLayer?.push(args as unknown as Record<string, unknown>);
    };
    window.gtag('js', new Date());
    window.gtag('config', measurementId, {
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    });
    analyticsEnabled = true;
  }
  if (!scriptRequested && !document.getElementById('playora-ga4')) {
    const script = document.createElement('script');
    script.id = 'playora-ga4';
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(measurementId);
    document.head.appendChild(script);
    scriptRequested = true;
  }
  return true;
}

/** Stops sending analytics events after consent is declined or withdrawn. */
export function disableGoogleAnalytics(): void {
  analyticsEnabled = false;
}

/** Analytics events are ignored until explicit consent enables GA4. */
export function trackPlayoraEvent(payload: PlayoraEvent): void {
  if (typeof window === 'undefined' || !analyticsEnabled || typeof window.gtag !== 'function') return;
  try {
    window.gtag('event', payload.event, {
      ...(payload.game_id ? { game_id: payload.game_id } : {}),
      ...(payload.result ? { result: payload.result } : {}),
    });
  } catch {
    // Analytics must never interrupt gameplay.
  }
}
