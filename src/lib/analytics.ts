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

/**
 * Vendor-neutral analytics bridge.
 * Events are emitted only when a host has configured Google Tag Manager or gtag.
 * No identifiers, names, scores, or personal data are sent.
 */
export function trackPlayoraEvent(payload: PlayoraEvent): void {
  if (typeof window === 'undefined') return;
  try {
    if (Array.isArray(window.dataLayer)) window.dataLayer.push({ ...payload });
    if (typeof window.gtag === 'function') {
      window.gtag('event', payload.event, {
        ...(payload.game_id ? { game_id: payload.game_id } : {}),
        ...(payload.result ? { result: payload.result } : {}),
      });
    }
  } catch {
    // Analytics must never interrupt gameplay.
  }
}
