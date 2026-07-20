"use client";

// Client analytics: fire-and-forget POSTs to /api/stats/ingest. The server
// (SQLite) is the single source of truth for the /stats dashboard. Uses
// keepalive so events survive navigation away from a page.

const INGEST = "/api/stats/ingest";

function post(body) {
  if (typeof window === "undefined") return;
  try {
    fetch(INGEST, {
      method: "POST",
      keepalive: true,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }).catch(() => {});
  } catch {
    /* ignore — analytics must never break the UI */
  }
}

// A user opened an event on the atlas (per-event hotspot).
export function recordEventFocus(id, period) {
  if (!id) return;
  post({ type: "event_focus", target: id, period: Number.isInteger(period) ? period : null });
}

// A route was viewed (site usage, per-route, daily).
export function trackPageView(path) {
  post({ type: "page_view", target: path || "/" });
}

// A new browser session started (unique-session counts).
export function trackSessionStart() {
  post({ type: "session_start" });
}
