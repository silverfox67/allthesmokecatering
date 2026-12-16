export type AnalyticsParams = Record<string, string | number | boolean | undefined>;

interface GtagWindow extends Window {
  gtag?: (
    command: "event",
    eventName: string,
    params?: AnalyticsParams
  ) => void;
  dataLayer?: Array<Record<string, unknown>>;
}

/**
 * Fires a lightweight GA4/GTM event safely via gtag or dataLayer.
 */
export function trackEvent(eventName: string, params?: AnalyticsParams): void {
  if (typeof window === "undefined") return;
  const win = window as GtagWindow;
  try {
    if (typeof win.gtag === "function") {
      win.gtag("event", eventName, params);
    } else if (Array.isArray(win.dataLayer)) {
      win.dataLayer.push({ event: eventName, ...(params || {}) });
    }
  } catch {
    // Never block user interactions on analytics
  }
}
