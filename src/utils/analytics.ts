export type AnalyticsParams = Record<string, string | number | boolean | undefined>;

interface GtagWindow extends Window {
  gtag?: (
    command: "event",
    eventName: string,
    params?: AnalyticsParams
  ) => void;
}

/**
 * Fires a lightweight GA4 event safely when gtag is loaded in the browser.
 */
export function trackEvent(eventName: string, params?: AnalyticsParams): void {
  if (typeof window === "undefined") return;
  const gtag = (window as GtagWindow).gtag;
  if (typeof gtag !== "function") return;
  try {
    gtag("event", eventName, params);
  } catch {
    // Never block user interactions on analytics
  }
}
